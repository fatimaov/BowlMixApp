import io
import logging
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from urllib.parse import parse_qs, urlparse

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/test")

from app import create_app
from app.config import Config
from app.routes.oauth_google import REDIRECT_URI, SCOPE


class OAuthSetupTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.target = Path(self.directory.name) / "refresh.token"
        self.environment = patch.dict(os.environ, {
            "FLASK_ENV": "development", "RENDER": "", "ENV": "", "APP_ENV": "", "NODE_ENV": "",
        })
        self.environment.start()
        self.addCleanup(self.environment.stop)
        self.addCleanup(self.directory.cleanup)
        self.app = create_app(Config)
        self.app.config.update(TESTING=True, GMAIL_OAUTH_SETUP_ENABLED=True,
                               GMAIL_CLIENT_ID="test-client", GMAIL_CLIENT_SECRET="test-secret",
                               GMAIL_OAUTH_TOKEN_FILE=str(self.target))
        self.client = self.app.test_client()

    def start(self):
        page = self.client.get("/oauth/google/start", base_url="http://localhost:5000")
        self.assertEqual(page.status_code, 200)
        csrf = re.search(r'name="csrf" value="([^"]+)"', page.get_data(as_text=True)).group(1)
        response = self.client.post("/oauth/google/start", base_url="http://localhost:5000",
                                    headers={"Origin": "http://localhost:5000"}, data={"csrf": csrf})
        self.assertEqual(response.status_code, 303)
        return parse_qs(urlparse(response.location).query)

    def callback(self, state, code="secret-code"):
        return self.client.get("/oauth/google/callback", base_url="http://localhost:5000",
                               query_string={"state": state, "code": code})

    def test_disabled_production_and_non_loopback_are_unavailable(self):
        self.app.config["GMAIL_OAUTH_SETUP_ENABLED"] = False
        self.assertEqual(self.client.get("/oauth/google/start", base_url="http://localhost:5000").status_code, 404)
        self.app.config["GMAIL_OAUTH_SETUP_ENABLED"] = True
        for key in ("RENDER", "FLASK_ENV", "APP_ENV", "ENV", "NODE_ENV"):
            with self.subTest(key=key), patch.dict(os.environ, {key: "production"}):
                self.assertEqual(self.client.get("/oauth/google/start", base_url="http://localhost:5000").status_code, 404)
        self.assertEqual(self.client.get("/oauth/google/start", base_url="http://localhost:5000",
                         environ_base={"REMOTE_ADDR": "192.0.2.1"}).status_code, 404)
        self.assertEqual(self.client.get("/oauth/google/start", base_url="http://127.0.0.1:5000").status_code, 404)

    def test_initiation_requires_same_origin_and_csrf(self):
        page = self.client.get("/oauth/google/start", base_url="http://localhost:5000")
        self.assertEqual(page.headers["Referrer-Policy"], "same-origin")
        csrf = re.search(r'name="csrf" value="([^"]+)"', page.get_data(as_text=True)).group(1)
        self.assertEqual(self.client.post("/oauth/google/start", base_url="http://localhost:5000",
                         data={"csrf": csrf}, headers={"Origin": "https://example.com"}).status_code, 403)
        self.assertEqual(self.client.post("/oauth/google/start", base_url="http://localhost:5000",
                         data={"csrf": "wrong"}, headers={"Origin": "http://localhost:5000"}).status_code, 403)
        self.assertEqual(self.client.post("/oauth/google/start", base_url="http://localhost:5000",
                         data={"csrf": csrf}, headers={"Origin": "null"}).status_code, 403)

    @patch("app.routes.oauth_google.requests.post")
    def test_callback_exchanges_once_and_saves_without_exposing_secrets(self, post):
        post.return_value = Mock(json=Mock(return_value={"refresh_token": "private-refresh", "scope": SCOPE}))
        params = self.start()
        self.assertEqual(params["redirect_uri"], [REDIRECT_URI])
        self.assertEqual(params["scope"], [SCOPE])
        self.assertEqual(params["access_type"], ["offline"])
        self.assertEqual(params["code_challenge_method"], ["S256"])
        state = params["state"][0]
        self.assertIn("invalid", self.callback("wrong").location)
        post.assert_not_called()
        response = self.callback(state)
        self.assertIn("saved", response.location)
        self.assertNotIn("private-refresh", response.location)
        self.assertNotIn("secret-code", response.location)
        self.assertEqual(self.target.read_text().strip(), "private-refresh")
        data = post.call_args.kwargs["data"]
        self.assertEqual(data["redirect_uri"], REDIRECT_URI)
        self.assertEqual(data["grant_type"], "authorization_code")
        self.assertIn("code_verifier", data)
        self.assertIn("invalid", self.callback(state).location)
        self.assertEqual(post.call_count, 1)

    @patch("app.routes.oauth_google.requests.post")
    def test_exchange_failure_preserves_existing_files_and_hides_secrets(self, post):
        post.side_effect = __import__("requests").RequestException("secret-code")
        state = self.start()["state"][0]
        response = self.callback(state)
        self.assertIn("failed", response.location)
        self.assertFalse(self.target.exists())
        page = self.client.get(response.location, base_url="http://localhost:5000")
        self.assertNotIn("secret-code", page.get_data(as_text=True))
        self.target.write_text("existing")
        self.assertEqual(self.client.get("/oauth/google/start", base_url="http://localhost:5000").status_code, 503)
        self.assertEqual(self.target.read_text(), "existing")

    @patch("app.routes.oauth_google.requests.post")
    def test_missing_refresh_or_wrong_scope_is_not_saved(self, post):
        for payload in ({"access_token": "access"}, {"refresh_token": "refresh", "scope": "other"}):
            with self.subTest(payload=payload):
                post.return_value = Mock(json=Mock(return_value=payload))
                state = self.start()["state"][0]
                self.assertIn("failed", self.callback(state).location)
                self.assertFalse(self.target.exists())

    def test_repository_path_is_rejected(self):
        self.app.config["GMAIL_OAUTH_TOKEN_FILE"] = str(Path(__file__).resolve().parents[2] / "unsafe.token")
        self.assertEqual(self.client.get("/oauth/google/start", base_url="http://localhost:5000").status_code, 503)

    def test_werkzeug_callback_log_is_redacted(self):
        logger = logging.getLogger("werkzeug")
        output = io.StringIO()
        handler = logging.StreamHandler(output)
        logger.addHandler(handler)
        try:
            logger.warning('%s', "GET /oauth/google/callback?code=secret-code&state=secret-state HTTP/1.1")
        finally:
            logger.removeHandler(handler)
        self.assertNotIn("secret-code", output.getvalue())
        self.assertNotIn("secret-state", output.getvalue())
        self.assertIn("[redacted]", output.getvalue())
