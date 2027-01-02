"""Local, opt-in setup for the project mailbox's Gmail refresh token."""

import base64
import hashlib
import ipaddress
import logging
import os
import re
import secrets
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import urlencode

import requests
from flask import Blueprint, current_app, make_response, redirect, render_template_string, request

oauth_google_bp = Blueprint("oauth_google", __name__)
REDIRECT_URI = "http://localhost:5000/oauth/google/callback"
ORIGIN = "http://localhost:5000"
SCOPE = "https://www.googleapis.com/auth/gmail.send"
COOKIE = "bowlmix_google_setup"
LIFETIME = 600
_attempts = {}
_lock = threading.Lock()


class OAuthLogFilter(logging.Filter):
    """Werkzeug normally logs the complete callback URL, including its code."""

    def filter(self, record):
        if isinstance(record.args, tuple):
            record.args = tuple(
                re.sub(r"(/oauth/google/callback)\?[^\s]*", r"\1?[redacted]", arg)
                if isinstance(arg, str) else arg
                for arg in record.args
            )
        return True


def install_oauth_log_filter():
    logger = logging.getLogger("werkzeug")
    if not any(isinstance(item, OAuthLogFilter) for item in logger.filters):
        logger.addFilter(OAuthLogFilter())


def permitted():
    if not current_app.config.get("GMAIL_OAUTH_SETUP_ENABLED"):
        return False
    if os.getenv("RENDER") or os.getenv("FLASK_ENV", "").lower() != "development":
        return False
    if any(os.getenv(key, "").lower() == "production" for key in ("ENV", "APP_ENV", "NODE_ENV")):
        return False
    if request.host != "localhost:5000":
        return False
    try:
        return ipaddress.ip_address(request.remote_addr).is_loopback
    except ValueError:
        return False


def private_response(body, status=None):
    response = make_response(body) if status is None else make_response(body, status)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Content-Security-Policy"] = "default-src 'none'; form-action 'self'; frame-ancestors 'none'"
    return response


def token_file():
    configured = Path(current_app.config.get("GMAIL_OAUTH_TOKEN_FILE") or "")
    if not configured.is_absolute() or not configured.parent.is_dir():
        raise ValueError("A private absolute token file path is required.")
    parent = configured.parent.resolve(strict=True)
    repo = Path(__file__).resolve().parents[3]
    target = parent / configured.name
    if target.is_relative_to(repo) or target.exists() or target.is_symlink() or not configured.name:
        raise ValueError("Use a private token file outside the repository.")
    if os.name == "posix" and parent.stat().st_mode & 0o077:
        raise ValueError("The token directory must be private.")
    return target


def save_refresh_token(token):
    target = token_file()
    fd, temporary = tempfile.mkstemp(prefix=".bowlmix-oauth-", dir=target.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            stream.write(token + "\n")
        # Publish the completed file without replacing an existing secret or other file.
        if os.name == "nt":
            # Windows rename fails if the destination already exists.
            os.rename(temporary, target)
        else:
            os.link(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def prune_attempts():
    cutoff = time.monotonic() - LIFETIME
    for key in list(_attempts):
        if _attempts[key]["created"] <= cutoff:
            del _attempts[key]


def result_redirect(status, clear_cookie=True):
    response = redirect("/oauth/google/result?" + urlencode({"status": status}), code=303)
    if clear_cookie:
        response.delete_cookie(COOKIE, path="/oauth/google")
    return private_response(response)


@oauth_google_bp.route("/oauth/google/start", methods=["GET", "POST"])
def start():
    if not permitted():
        return private_response("Not found.", 404)
    if not current_app.config.get("GMAIL_CLIENT_ID") or not current_app.config.get("GMAIL_CLIENT_SECRET"):
        return private_response("Configure the local Google OAuth client first.", 503)
    try:
        token_file()
    except (OSError, ValueError):
        return private_response("Configure a private token file outside the repository first.", 503)

    if request.method == "GET":
        key, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
        with _lock:
            prune_attempts()
            if len(_attempts) >= 32:
                return private_response("Too many pending setup attempts. Try again later.", 429)
            _attempts[key] = {"csrf": csrf, "created": time.monotonic()}
        response = private_response(render_template_string(
            '<!doctype html><title>BowlMix Gmail setup</title><h1>Authorize Gmail</h1>'
            '<p>Choose bowlmixapp@gmail.com on the Google consent screen. The token will be saved to the configured private file.</p>'
            '<form method="post"><input type="hidden" name="csrf" value="{{ csrf }}">'
            '<button type="submit">Continue to Google</button></form>', csrf=csrf))
        # Browsers may send Origin: null for form POSTs from a no-referrer page.
        # This page has no credentials in its URL. Keep other responses no-referrer.
        response.headers["Referrer-Policy"] = "same-origin"
        response.set_cookie(COOKIE, key, httponly=True, samesite="Lax", path="/oauth/google",
                            max_age=LIFETIME)
        return response

    key = request.cookies.get(COOKIE, "")
    csrf = request.form.get("csrf", "")
    with _lock:
        prune_attempts()
        attempt = _attempts.get(key)
        if (request.headers.get("Origin") != ORIGIN or not attempt or "state" in attempt
                or not secrets.compare_digest(attempt["csrf"], csrf)):
            return private_response("Invalid setup request. Start again.", 403)
        state = secrets.token_urlsafe(32)
        verifier = secrets.token_urlsafe(64)
        attempt.update(state=state, verifier=verifier)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    query = urlencode({
        "client_id": current_app.config["GMAIL_CLIENT_ID"],
        "redirect_uri": REDIRECT_URI,
        "response_type": "code",
        "scope": SCOPE,
        "access_type": "offline",
        "prompt": "consent",
        "login_hint": "bowlmixapp@gmail.com",
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    })
    return private_response(redirect("https://accounts.google.com/o/oauth2/v2/auth?" + query, code=303))


@oauth_google_bp.get("/oauth/google/callback")
def callback():
    if not permitted():
        return private_response("Not found.", 404)
    key = request.cookies.get(COOKIE, "")
    state = request.args.get("state", "")
    with _lock:
        prune_attempts()
        attempt = _attempts.get(key)
        if not attempt or not attempt.get("state") or not secrets.compare_digest(attempt["state"], state):
            return result_redirect("invalid", clear_cookie=False)
        del _attempts[key]
    code = request.args.get("code")
    if request.args.get("error") or not code:
        return result_redirect("failed")
    try:
        response = requests.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "client_id": current_app.config["GMAIL_CLIENT_ID"],
            "client_secret": current_app.config["GMAIL_CLIENT_SECRET"],
            "redirect_uri": REDIRECT_URI,
            "grant_type": "authorization_code",
            "code_verifier": attempt["verifier"],
        }, timeout=15)
        response.raise_for_status()
        data = response.json()
        refresh = data.get("refresh_token")
        if not isinstance(refresh, str) or not refresh or "\n" in refresh or "\r" in refresh:
            return result_redirect("failed")
        if data.get("scope") and SCOPE not in data["scope"].split():
            return result_redirect("failed")
        save_refresh_token(refresh)
    except (requests.RequestException, OSError, ValueError, KeyError, TypeError):
        return result_redirect("failed")
    return result_redirect("saved")


@oauth_google_bp.get("/oauth/google/result")
def result():
    if not permitted():
        return private_response("Not found.", 404)
    messages = {
        "saved": "Refresh token saved to the configured private file. Copy it into GMAIL_REFRESH_TOKEN using your local secret manager.",
        "invalid": "The setup request expired or was invalid. Start again.",
        "failed": "Authorization or token storage failed. Check your local configuration and start again.",
    }
    return private_response("<!doctype html><title>BowlMix Gmail setup</title><p>"
                            + messages.get(request.args.get("status"), messages["failed"])
                            + '</p><a href="/oauth/google/start">Start again</a>')
