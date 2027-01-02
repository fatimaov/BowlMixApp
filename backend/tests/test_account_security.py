import os
import unittest
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from datetime import timedelta
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/test")

from flask_jwt_extended import create_access_token
from sqlalchemy import select

from app import create_app
from app.config import Config, db
from app.models import AccountToken, SecurityRollout, User
from app.services import account_security_service as security
from app.services.auth_service import hash_password


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "isolated-test-key-with-at-least-32-bytes"
    RATELIMIT_ENABLED = False


class AccountSecurityTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestConfig)
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        db.session.add(SecurityRollout(id=1))
        db.session.commit()
        self.sent = []
        self.app.config["ACCOUNT_EMAIL_SENDER"] = lambda email, purpose, link: self.sent.append((email, purpose, link))
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def post(self, path, data, token=None):
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        return self.client.post("/api/auth/" + path, json=data, headers=headers)

    def link_token(self):
        return parse_qs(urlparse(self.sent[-1][2]).query)["token"][0]

    def user(self, email="old@example.com", username="tester"):
        user = User(email=email, username=username, password_hash=hash_password("password123"))
        db.session.add(user)
        db.session.commit()
        return user

    def login(self, email="old@example.com", password="password123"):
        response = self.post("login", {"email": email, "password": password})
        self.assertEqual(response.status_code, 200, response.json)
        return response.json["data"]["access_token"]

    def me(self, token):
        return self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})

    def test_registration_resend_correction_and_single_use(self):
        security.activate_rollout()
        response = self.post("registration/request", {"email": "new@example.com"})
        self.assertEqual(response.status_code, 200)
        management = response.json["data"]["management"]
        first = self.link_token()
        self.assertEqual(self.post("registration/manage", {"management": "wrong", "email": "other@example.com"}).status_code, 400)
        self.assertEqual(self.post("registration/manage", {"management": management, "email": "other@example.com"}).status_code, 200)
        second = self.link_token()
        payload = {"username": "newuser", "password": "password123", "confirmation": "password123"}
        self.assertEqual(self.post("registration/complete", {**payload, "token": first}).status_code, 400)
        self.assertEqual(self.post("registration/complete", {**payload, "token": second}).status_code, 200)
        self.assertEqual(self.post("registration/complete", {**payload, "token": second}).status_code, 400)
        user = db.session.execute(select(User).where(User.email == "other@example.com")).scalar_one()
        self.assertTrue(user.email_verified)
        self.login("other@example.com")

    def test_registration_deadlines_and_failed_replacement(self):
        security.activate_rollout()
        start = security.now()
        with patch.object(security, "now", return_value=start):
            response = self.post("registration/request", {"email": "new@example.com"})
        management = response.json["data"]["management"]
        first = self.link_token()
        def fail(*_args):
            raise security.DeliveryError("Email could not be sent.")
        self.app.config["ACCOUNT_EMAIL_SENDER"] = fail
        with patch.object(security, "now", return_value=start + timedelta(minutes=2)):
            self.assertEqual(self.post("registration/manage", {"management": management, "email": "other@example.com"}).status_code, 503)
            self.assertEqual(self.post("links/inspect", {"token": first, "purpose": "register"}).status_code, 200)
        with patch.object(security, "now", return_value=start + timedelta(minutes=21)):
            self.assertEqual(self.post("links/inspect", {"token": first, "purpose": "register"}).status_code, 400)
        with patch.object(security, "now", return_value=start + timedelta(hours=48)):
            self.assertEqual(self.post("registration/manage", {"management": management}).status_code, 400)

    def test_grace_boundaries_and_identifier_release(self):
        user = self.user()
        launch = security.activate_rollout()
        with patch.object(security, "now", return_value=launch + timedelta(days=30, seconds=-1)):
            token = self.login()
            db.session.refresh(user)
            self.assertIsNotNone(user.verification_deadline)
        with patch.object(security, "now", return_value=launch + timedelta(days=37)):
            self.assertEqual(self.me(token).status_code, 401)
            self.assertTrue(security.available("email", user.email))
            db.session.commit()
        db.session.refresh(user)
        self.assertEqual(user.deletion_reason, security.POLICY_DELETION)

    def test_dormant_cleanup_and_activation_is_idempotent(self):
        user = self.user()
        demo = self.user("demo@email.com", "BowlMixDemo")
        launch = security.activate_rollout()
        self.assertEqual(security.activate_rollout(), launch)
        with patch.object(security, "now", return_value=launch + timedelta(days=30)):
            security.cleanup()
            security.cleanup()
        db.session.refresh(user)
        db.session.refresh(demo)
        self.assertFalse(user.is_active)
        self.assertTrue(demo.is_active)
        self.assertTrue(demo.email_verified)

    def test_email_change_reset_and_session_invalidation(self):
        self.app.config["ACCOUNT_EMAIL_PER_MINUTE"] = 10
        user = self.user()
        security.activate_rollout()
        token = self.login()
        self.assertEqual(self.post("email/verify", {}, token).status_code, 200)
        self.assertEqual(self.post("email/confirm", {"purpose": "verify_email", "token": self.link_token()}).status_code, 200)
        self.assertEqual(self.post("password/request", {"email": user.email}).status_code, 200)
        reset = self.link_token()
        self.assertEqual(self.post("email/request", {"email": "new@example.com", "current_password": "wrong"}, token).status_code, 400)
        self.assertEqual(self.post("email/request", {"email": "new@example.com", "current_password": "password123"}, token).status_code, 200)
        change = self.link_token()
        self.assertEqual(self.post("email/confirm", {"purpose": "email_change", "token": change}).status_code, 200)
        self.assertEqual(self.me(token).status_code, 401)
        self.assertEqual(self.post("password/reset", {"token": reset, "password": "newpassword", "confirmation": "newpassword"}).status_code, 400)
        self.assertEqual(self.post("password/request", {"email": "new@example.com"}).status_code, 200)
        reset = self.link_token()
        fresh = self.login("new@example.com")
        payload = {"token": reset, "password": "newpassword", "confirmation": "newpassword"}
        self.assertEqual(self.post("password/reset", payload).status_code, 200)
        self.assertEqual(self.post("password/reset", payload).status_code, 400)
        self.assertEqual(self.me(fresh).status_code, 401)
        self.login("new@example.com", "newpassword")

    def test_password_change_revokes_pending_email_change(self):
        self.user()
        security.activate_rollout()
        token = self.login()
        self.assertEqual(self.post("email/request", {"email": "new@example.com", "current_password": "password123"}, token).status_code, 200)
        change = self.link_token()
        response = self.client.patch("/api/auth/me", json={"current_password": "password123", "new_password": "newpassword"},
            headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.post("email/confirm", {"purpose": "email_change", "token": change}).status_code, 400)
        self.assertEqual(self.me(token).status_code, 401)

    def test_password_change_preserves_sessions_before_activation(self):
        user = self.user()
        old = self.login()
        versionless = create_access_token(identity=str(user.id))
        response = self.client.patch("/api/auth/me", json={"current_password": "password123", "new_password": "newpassword"},
            headers={"Authorization": f"Bearer {old}"})
        self.assertEqual(response.status_code, 200)
        db.session.refresh(user)
        self.assertEqual(user.session_version, 0)
        self.assertEqual(self.me(old).status_code, 200)
        self.assertEqual(self.me(versionless).status_code, 200)
        self.login(password="newpassword")
        self.assertEqual(self.post("login", {"email": user.email, "password": "password123"}).status_code, 400)

    def test_password_change_revokes_sessions_after_activation(self):
        user = self.user()
        old = self.login()
        security.activate_rollout()
        self.assertEqual(self.me(old).status_code, 200)
        response = self.client.patch("/api/auth/me", json={"current_password": "password123", "new_password": "newpassword"},
            headers={"Authorization": f"Bearer {old}"})
        self.assertEqual(response.status_code, 200)
        db.session.refresh(user)
        self.assertEqual(user.session_version, 1)
        self.assertEqual(self.me(old).status_code, 401)
        self.login(password="newpassword")

    def test_legacy_registration_only_before_activation(self):
        payload = {"username": "legacyuser", "email": "legacy@example.com", "password": "password123"}
        self.assertEqual(self.post("register", payload).status_code, 201)
        security.activate_rollout()
        response = self.post("register", {**payload, "username": "otheruser", "email": "other@example.com"})
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json["error"]["code"], "VERIFICATION_REQUIRED")
        self.assertIsNone(User.query.filter_by(email="other@example.com").first())

    def test_durable_limits_and_generic_reset(self):
        self.user()
        security.activate_rollout()
        self.assertEqual(self.post("password/request", {"email": "old@example.com"}).json,
                         self.post("password/request", {"email": "missing@example.com"}).json)
        response = self.post("registration/request", {"email": "other@example.com"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.post("registration/request", {"email": "other@example.com"}).status_code, 429)

    def test_demo_email_is_reserved_without_a_demo_account(self):
        self.user()
        security.activate_rollout()
        token = self.login()
        self.assertEqual(self.post("registration/request", {"email": "DEMO@email.com"}).status_code, 400)
        self.assertEqual(self.post("email/request", {
            "email": "DEMO@email.com", "current_password": "password123",
        }, token).status_code, 400)
        self.assertEqual(self.sent, [])

    def test_versionless_tokens_cannot_survive_password_change(self):
        user = self.user()
        old = create_access_token(identity=str(user.id))
        security.activate_rollout()
        self.assertEqual(self.me(old).status_code, 200)
        response = self.client.patch("/api/auth/me", json={"current_password": "password123", "new_password": "newpassword"},
            headers={"Authorization": f"Bearer {old}"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.me(old).status_code, 401)

    def test_concurrent_registration_cannot_claim_same_username(self):
        if db.engine.dialect.name != "postgresql":
            self.skipTest("Concurrent uniqueness requires PostgreSQL.")
        security.activate_rollout()
        self.assertEqual(self.post("registration/request", {"email": "first@example.com"}).status_code, 200)
        first = self.link_token()
        self.assertEqual(self.post("registration/request", {"email": "second@example.com"}).status_code, 200)
        second = self.link_token()
        barrier = Barrier(2)

        def finish(token):
            with self.app.test_client() as client:
                barrier.wait(timeout=10)
                return client.post("/api/auth/registration/complete", json={
                    "token": token, "username": "sameusername",
                    "password": "password123", "confirmation": "password123",
                }).status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(finish, (first, second)))
        self.assertEqual(sorted(results), [200, 400])

    def test_registration_resend_and_completion_serialize(self):
        if db.engine.dialect.name != "postgresql":
            self.skipTest("Concurrent locking requires PostgreSQL.")
        self.app.config["ACCOUNT_EMAIL_PER_MINUTE"] = 10
        security.activate_rollout()
        response = self.post("registration/request", {"email": "new@example.com"})
        management = response.json["data"]["management"]
        token = self.link_token()
        barrier = Barrier(2)

        def submit(path, payload):
            with self.app.test_client() as client:
                barrier.wait(timeout=10)
                return client.post("/api/auth/" + path, json=payload).status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            resend = pool.submit(submit, "registration/manage", {"management": management})
            complete = pool.submit(submit, "registration/complete", {
                "token": token, "username": "newuser",
                "password": "password123", "confirmation": "password123",
            })
            self.assertEqual(sorted([resend.result(timeout=20), complete.result(timeout=20)]), [200, 400])


if __name__ == "__main__":
    unittest.main()
