import os
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/test")

from app import create_app
from app.config import Config, db
from app.models import AccountToken, EmailRequest, PendingRegistration, SecurityRollout


class AdminTestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    RATELIMIT_ENABLED = False


class SecurityAdminTests(unittest.TestCase):
    def setUp(self):
        with patch.dict(os.environ, {"FLASK_ENV": "development", "ENABLE_ADMIN": "1"}):
            self.app = create_app(AdminTestConfig)
        self.context = self.app.app_context()
        self.context.push()
        db.create_all()
        now = datetime.now(timezone.utc)
        db.session.add_all([
            SecurityRollout(id=1, launched_at=now),
            PendingRegistration(id=1, email="private@example.com", management_hash="m" * 64, expires_at=now),
            AccountToken(id=1, token_hash="t" * 64, purpose="registration", registration_id=1,
                         email="private@example.com", expires_at=now),
            EmailRequest(id=1, destination_hash="d" * 64, ip_hash="i" * 64, created_at=now),
        ])
        db.session.commit()
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.context.pop()

    def test_security_views_hide_sensitive_fields_and_reject_mutations(self):
        for endpoint, model in (("securityrollout", SecurityRollout), ("pendingregistration", PendingRegistration),
                                ("accounttoken", AccountToken), ("emailrequest", EmailRequest)):
            with self.subTest(endpoint=endpoint):
                base = f"/admin/{endpoint}/"
                response = self.client.get(base)
                self.assertEqual(response.status_code, 200)
                for secret in ("private@example.com", "m" * 64, "t" * 64, "d" * 64, "i" * 64):
                    self.assertNotIn(secret, response.get_data(as_text=True))
                for path in ("new/", "edit/?id=1"):
                    self.assertIn(self.client.get(base + path).status_code, (302, 403, 404))
                for path in ("new/", "edit/?id=1", "delete/", "action/", "export/extra.json"):
                    response = self.client.post(base + path, data={"id": "1", "rowid": "1", "action": "delete"})
                    self.assertIn(response.status_code, (302, 400, 403, 404, 405))
                self.assertEqual(db.session.query(model).count(), 1)

    def test_admin_is_unavailable_outside_development(self):
        with patch.dict(os.environ, {"FLASK_ENV": "production", "ENABLE_ADMIN": "1"}):
            app = create_app(AdminTestConfig)
        self.assertEqual(app.test_client().get("/admin/").status_code, 404)

    def test_security_lists_explain_their_purpose(self):
        descriptions = {
            "securityrollout": "Records when email verification was activated.",
            "pendingregistration": "Tracks registrations awaiting email verification and account setup",
            "accounttoken": "Tracks verification and password reset links by purpose and owner",
            "emailrequest": "Records email requests used to enforce sending limits.",
        }
        for endpoint, description in descriptions.items():
            with self.subTest(endpoint=endpoint):
                page = self.client.get(f"/admin/{endpoint}/").get_data(as_text=True)
                self.assertIn(description, page)
                self.assertLess(page.index(description), page.index('class="table table-striped'))
        self.assertNotIn("Records when email verification was activated.",
                         self.client.get("/admin/ingredient/").get_data(as_text=True))
