import os
import unittest

# The application config requires a PostgreSQL URL at import time. Tests
# override the engine with an isolated, in-memory database below.
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/test")

from flask_jwt_extended import create_access_token

from app import create_app
from app.config import Config, db
from app.models import User


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    JWT_SECRET_KEY = "isolated-test-key-for-unit-tests-only"
    RATELIMIT_ENABLED = False


class ActiveAccountTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(TestConfig)
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        user = User(username="tester", email="test@example.com", password_hash="unused")
        db.session.add(user)
        db.session.commit()
        self.user_id = str(user.id)
        self.token = create_access_token(identity=self.user_id)
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def headers(self, token=None):
        return {"Authorization": f"Bearer {token or self.token}"}

    def test_active_account_can_access_protected_routes(self):
        self.assertEqual(self.client.get("/api/auth/me", headers=self.headers()).status_code, 200)
        self.assertEqual(self.client.get("/api/saved-bowls", headers=self.headers()).status_code, 200)

    def test_deactivation_invalidates_existing_token(self):
        response = self.client.patch("/api/auth/me", json={"is_active": False}, headers=self.headers())
        self.assertEqual(response.status_code, 200)
        for path in ("/api/auth/me", "/api/ingredients", "/api/saved-bowls"):
            with self.subTest(path=path):
                response = self.client.get(path, headers=self.headers())
                self.assertEqual(response.status_code, 401)
                self.assertEqual(response.json["error"]["code"], "ACCOUNT_INACTIVE")
        for path in ("/api/bowls/build", "/api/bowls/generate", "/api/ai/pairing-suggestions"):
            with self.subTest(path=path):
                self.assertEqual(self.client.post(path, json={}, headers=self.headers()).status_code, 401)

    def test_missing_user_is_rejected(self):
        token = create_access_token(identity="999999")
        response = self.client.get("/api/auth/me", headers=self.headers(token))
        self.assertEqual(response.status_code, 401)

    def test_demo_profile_cannot_be_changed_or_deactivated(self):
        demo = User(username="BowlMixDemo", email="demo@email.com", password_hash="unused")
        db.session.add(demo)
        db.session.commit()
        token = create_access_token(identity=str(demo.id))

        for payload in (
            {"email": "other@example.com"},
            {"username": "changed"},
            {"current_password": "old", "new_password": "new-password"},
            {"is_active": False},
        ):
            with self.subTest(payload=payload):
                response = self.client.patch("/api/auth/me", json=payload, headers=self.headers(token))
                self.assertEqual(response.status_code, 403)
                self.assertEqual(response.json["error"]["code"], "DEMO_ACCOUNT_PROTECTED")

        db.session.refresh(demo)
        self.assertEqual(demo.email, "demo@email.com")
        self.assertTrue(demo.is_active)

    def test_other_accounts_cannot_take_demo_email(self):
        response = self.client.patch(
            "/api/auth/me", json={"email": "DEMO@email.com"}, headers=self.headers()
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
