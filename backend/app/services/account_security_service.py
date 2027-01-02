import hashlib
import secrets
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import base64

import requests
from flask import current_app
from sqlalchemy import select, text, update
from sqlalchemy.exc import IntegrityError

from app.config import db
from app.models import AccountToken, EmailRequest, PendingRegistration, SecurityRollout, User
from app.services.auth_service import (
    DEMO_ACCOUNT_EMAIL, hash_password, normalize_username, validate_and_normalize_email,
    validate_password, validate_username,
)

POLICY_DELETION = "verification_expired"
LINK_LIFETIME = timedelta(minutes=20)
REGISTRATION_LIFETIME = timedelta(hours=48)
GRACE = timedelta(days=7)
START_WINDOW = timedelta(days=30)
COMPATIBILITY = timedelta(days=37)


class SecurityError(ValueError):
    pass


class DeliveryError(SecurityError):
    pass


class SendLimitError(SecurityError):
    pass


def now():
    return datetime.now(timezone.utc)


def aware(value):
    return value.replace(tzinfo=timezone.utc) if value and value.tzinfo is None else value


def digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()

# when did the feature launch?
def rollout_time():
    record = db.session.get(SecurityRollout, 1)
    return aware(record.launched_at) if record else None

# start the rollout once
def activate_rollout():
    record = db.session.execute(select(SecurityRollout).where(SecurityRollout.id == 1).with_for_update()).scalar_one()
    if record.launched_at is not None:
        return aware(record.launched_at)
    record.launched_at = now()
    db.session.execute(update(User).where(User.is_active.is_(True), User.deleted_at.is_(None),
        User.email != DEMO_ACCOUNT_EMAIL).values(verification_required=True, email_verified=False))
    db.session.execute(update(User).where(User.email == DEMO_ACCOUNT_EMAIL).values(
        verification_required=False, email_verified=True))
    db.session.commit()
    return aware(record.launched_at)

# check whether time has run out
def expire_user(user, at=None):
    at = at or now()
    launch = rollout_time()
    if not launch or not user.verification_required or user.email_verified or not user.is_active:
        return False
    deadline = aware(user.verification_deadline)
    if (deadline and at >= deadline) or (not deadline and at >= launch + START_WINDOW):
        user.is_active = False
        user.deleted_at = at.replace(tzinfo=None)
        user.deletion_reason = POLICY_DELETION
        user.session_version += 1
        return True
    return False

# start grace or allow access
def check_access(user, start_grace=False):
    if user and start_grace:
        user = db.session.execute(select(User).where(User.id == user.id).with_for_update()
            .execution_options(populate_existing=True)).scalar_one_or_none()
    if not user or not user.is_active or user.deleted_at:
        return False
    if expire_user(user):
        db.session.commit()
        return False
    if start_grace and user.verification_required and not user.verification_deadline:
        user.verification_deadline = now() + GRACE
        db.session.commit()
    return True


def cleanup():
    at = now()
    for user in db.session.execute(select(User).where(User.verification_required.is_(True),
            User.is_active.is_(True)).with_for_update()).scalars():
        expire_user(user, at)
    # Keep token history until its parent registration can be removed safely.
    expired_ids = select(PendingRegistration.id).where(PendingRegistration.expires_at <= at)
    db.session.execute(AccountToken.__table__.delete().where(AccountToken.registration_id.in_(expired_ids)))
    db.session.execute(PendingRegistration.__table__.delete().where(PendingRegistration.expires_at <= at))
    db.session.execute(EmailRequest.__table__.delete().where(EmailRequest.created_at < at - timedelta(days=2)))
    db.session.commit()


def available(field, value, exclude_id=None):
    # Reserve the shared demo identity even if its account has not been seeded.
    if field == "email" and value.lower() == DEMO_ACCOUNT_EMAIL:
        return False
    statement = select(User).where(getattr(User, field) == value,
        (User.deletion_reason.is_(None) | (User.deletion_reason != POLICY_DELETION))).with_for_update()
    for user in db.session.execute(statement).scalars():
        if expire_user(user):
            db.session.flush()
        elif user.id != exclude_id:
            return False
    return True


def suggested_username():
    number = 0
    while True:
        candidate = f"bowlityourway{number:03d}"
        if available("username", candidate):
            return candidate
        number += 1


def reserve_send(email, ip):
    # Serialize counter checks on PostgreSQL across workers.
    if db.session.get_bind().dialect.name == "postgresql":
        db.session.execute(text("SELECT pg_advisory_xact_lock(710463921)"))
    at = now()
    destination = digest(email)
    ip_hash = digest(ip or "unknown")
    rows = db.session.execute(select(EmailRequest.created_at).where(
        EmailRequest.destination_hash == destination, EmailRequest.created_at > at - timedelta(hours=1))).scalars().all()
    ip_rows = db.session.execute(select(EmailRequest.id).where(
        EmailRequest.ip_hash == ip_hash, EmailRequest.created_at > at - timedelta(minutes=15))).scalars().all()
    minute_rows = sum(aware(row) > at - timedelta(minutes=1) for row in rows)
    if (len(rows) >= current_app.config["ACCOUNT_EMAIL_PER_HOUR"] or
        minute_rows >= current_app.config["ACCOUNT_EMAIL_PER_MINUTE"] or
        len(ip_rows) >= current_app.config["ACCOUNT_EMAIL_IP_PER_15_MINUTES"]):
        raise SendLimitError("Please wait before requesting another email.")
    db.session.add(EmailRequest(destination_hash=destination, ip_hash=ip_hash, created_at=at))


def send_message(email, purpose, secret):
    sender = current_app.config.get("ACCOUNT_EMAIL_SENDER")
    link = f"{current_app.config['FRONTEND_URL'].rstrip('/')}/account/complete/{purpose}?token={secret}"
    if sender:
        sender(email, purpose, link)
        return
    if current_app.config.get("ACCOUNT_EMAIL_MODE") == "local":
        directory = current_app.config.get("ACCOUNT_MAILBOX_DIR")
        if not directory or os.getenv("RENDER") or os.getenv("FLASK_ENV") == "production":
            raise DeliveryError("Configure a local mailbox directory for development.")
        try:
            path = Path(directory)
            path.mkdir(mode=0o700, parents=True, exist_ok=True)
            name = path / f"{secrets.token_hex(16)}.eml"
            message = EmailMessage()
            message["To"] = email
            message["Subject"] = f"BowlMix {purpose}"
            message.set_content(link)
            fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, "wb") as stream:
                stream.write(message.as_bytes())
        except OSError:
            raise DeliveryError("Local email could not be saved.") from None
        return
    try:
        response = requests.post("https://oauth2.googleapis.com/token", data={
            "client_id": current_app.config["GMAIL_CLIENT_ID"],
            "client_secret": current_app.config["GMAIL_CLIENT_SECRET"],
            "refresh_token": current_app.config["GMAIL_REFRESH_TOKEN"],
            "grant_type": "refresh_token",
        }, timeout=15)
        response.raise_for_status()
        access_token = response.json()["access_token"]
        message = EmailMessage()
        message["From"] = "bowlmixapp@gmail.com"
        message["To"] = email
        message["Subject"] = "BowlMix account link"
        message.set_content(f"Open this link to {purpose.replace('_', ' ')}: {link}\nThis link expires in 20 minutes.")
        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
        result = requests.post("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
            headers={"Authorization": f"Bearer {access_token}"}, json={"raw": raw}, timeout=15)
        result.raise_for_status()
    except (requests.RequestException, KeyError, ValueError):
        current_app.logger.error("Gmail account email delivery failed; check OAuth configuration.")
        raise DeliveryError("Email could not be sent. Please try again later.") from None


def issue_token(purpose, email, ip, user_id=None, registration=None):
    reserve_send(email, ip)
    secret = secrets.token_urlsafe(32)
    expiry = now() + LINK_LIFETIME
    if registration:
        expiry = min(expiry, aware(registration.expires_at))
    token = AccountToken(token_hash=digest(secret), purpose=purpose, email=email,
        user_id=user_id, registration_id=registration.id if registration else None, expires_at=expiry)
    db.session.add(token)
    db.session.flush()
    try:
        send_message(email, purpose, secret)
    except DeliveryError:
        token.consumed_at = now()
        db.session.commit()
        raise
    if registration:
        registration.email = email
    scope = AccountToken.registration_id == registration.id if registration else AccountToken.user_id == user_id
    db.session.execute(update(AccountToken).where(scope, AccountToken.purpose == purpose,
        AccountToken.id < token.id, AccountToken.consumed_at.is_(None)).values(consumed_at=now()))
    db.session.commit()


def begin_registration(email, ip):
    email = validate_and_normalize_email(email)
    if not available("email", email):
        raise SecurityError("Unable to register with this email.")
    management = secrets.token_urlsafe(32)
    registration = PendingRegistration(email=email, management_hash=digest(management),
        expires_at=now() + REGISTRATION_LIFETIME)
    db.session.add(registration)
    db.session.commit()
    issue_token("register", email, ip, registration=registration)
    return management, registration


def manage_registration(management, ip, new_email=None):
    if not isinstance(management, str):
        raise SecurityError("Start registration again.")
    registration = db.session.execute(select(PendingRegistration).where(
        PendingRegistration.management_hash == digest(management)).with_for_update()).scalar_one_or_none()
    if not registration or registration.completed_at or now() >= aware(registration.expires_at):
        raise SecurityError("Registration expired. Start again.")
    email = validate_and_normalize_email(new_email) if new_email is not None else registration.email
    if not available("email", email):
        raise SecurityError("Unable to register with this email.")
    # The address and superseded tokens change only after a successful send.
    issue_token("register", email, ip, registration=registration)


def locked_token(secret, purpose):
    if not isinstance(secret, str) or not secret:
        raise SecurityError("This link is invalid or expired.")
    token = db.session.execute(select(AccountToken).where(AccountToken.token_hash == digest(secret),
        AccountToken.purpose == purpose).with_for_update()
        .execution_options(populate_existing=True)).scalar_one_or_none()
    if not token or token.consumed_at or now() >= aware(token.expires_at):
        raise SecurityError("This link is invalid or expired.")
    return token


def locked_user_token(secret, purpose):
    if not isinstance(secret, str) or not secret:
        raise SecurityError("This link is invalid or expired.")
    token = db.session.execute(select(AccountToken).where(AccountToken.token_hash == digest(secret),
        AccountToken.purpose == purpose)).scalar_one_or_none()
    if not token or not token.user_id:
        raise SecurityError("This link is invalid or expired.")
    user = db.session.execute(select(User).where(User.id == token.user_id).with_for_update()
        .execution_options(populate_existing=True)).scalar_one_or_none()
    return user, locked_token(secret, purpose)


def complete_registration(secret, username, password, confirmation):
    if not isinstance(secret, str) or not secret:
        raise SecurityError("This link is invalid or expired.")
    candidate = db.session.execute(select(AccountToken).where(
        AccountToken.token_hash == digest(secret), AccountToken.purpose == "register")).scalar_one_or_none()
    if not candidate or not candidate.registration_id:
        raise SecurityError("This link is invalid or expired.")
    # Registration management takes this lock before replacing its tokens.
    registration = db.session.execute(select(PendingRegistration).where(
        PendingRegistration.id == candidate.registration_id).with_for_update()
        .execution_options(populate_existing=True)).scalar_one_or_none()
    token = locked_token(secret, "register")
    if not registration or registration.completed_at or now() >= aware(registration.expires_at) or token.email != registration.email:
        raise SecurityError("This registration has expired.")
    username = normalize_username(username)
    validate_username(username)
    validate_password(password)
    if password != confirmation:
        raise SecurityError("Passwords do not match.")
    if not available("email", token.email) or not available("username", username):
        raise SecurityError("Email or username is already registered.")
    user = User(username=username, email=token.email, password_hash=hash_password(password),
        email_verified=True, verification_required=False, session_version=0, is_active=True)
    db.session.add(user)
    registration.completed_at = now()
    token.consumed_at = now()
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise SecurityError("Email or username is already registered.") from None


def request_email_change(user, email, password, ip):
    from app.services.auth_service import protect_demo_account, verify_password
    protect_demo_account(user)
    if not verify_password(user.password_hash, password or ""):
        raise SecurityError("Current password is incorrect.")
    email = validate_and_normalize_email(email)
    if email == user.email or not available("email", email, user.id):
        raise SecurityError("Unable to use this email.")
    issue_token("email_change", email, ip, user_id=user.id)


def request_current_verification(user, ip):
    if user.email_verified:
        raise SecurityError("Email is already verified.")
    issue_token("verify_email", user.email, ip, user_id=user.id)


def invalidate_sensitive(user):
    user.session_version += 1
    db.session.execute(update(AccountToken).where(AccountToken.user_id == user.id,
        AccountToken.purpose.in_(("reset_password", "email_change", "verify_email")),
        AccountToken.consumed_at.is_(None)).values(consumed_at=now()))


def confirm_email(secret, purpose):
    if purpose not in ("email_change", "verify_email"):
        raise SecurityError("Invalid link.")
    user, token = locked_user_token(secret, purpose)
    if not check_access(user) or user.email == DEMO_ACCOUNT_EMAIL:
        raise SecurityError("Account is unavailable.")
    if purpose == "verify_email" and token.email != user.email:
        raise SecurityError("This link is no longer valid.")
    if purpose == "email_change":
        if not available("email", token.email, user.id):
            raise SecurityError("Unable to use this email.")
        user.email = token.email
        invalidate_sensitive(user)
    user.email_verified = True
    user.verification_required = False
    user.verification_deadline = None
    token.consumed_at = now()
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise SecurityError("Unable to use this email.") from None


def request_reset(email, ip):
    email = validate_and_normalize_email(email)
    user = db.session.execute(select(User).where(User.email == email, User.is_active.is_(True),
        User.deleted_at.is_(None), User.email_verified.is_(True)).with_for_update()).scalar_one_or_none()
    if user and user.email != DEMO_ACCOUNT_EMAIL:
        try:
            issue_token("reset_password", email, ip, user_id=user.id)
        except (SendLimitError, DeliveryError):
            db.session.rollback()
    else:
        # Count unknown addresses too so the response cannot reveal account existence.
        try:
            reserve_send(email, ip)
            db.session.commit()
        except SendLimitError:
            db.session.rollback()


def complete_reset(secret, password, confirmation):
    user, token = locked_user_token(secret, "reset_password")
    if not check_access(user) or not user.email_verified or user.email != token.email or user.email == DEMO_ACCOUNT_EMAIL:
        raise SecurityError("This link is no longer valid.")
    validate_password(password, "New password")
    if password != confirmation:
        raise SecurityError("Passwords do not match.")
    user.password_hash = hash_password(password)
    invalidate_sensitive(user)
    token.consumed_at = now()
    db.session.commit()
