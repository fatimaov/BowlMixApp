from functools import wraps

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy.exc import IntegrityError

from app.config import db
from app.services import account_security_service as security
from app.services.auth_service import get_user_by_id
from app.utils import get_json_object_payload, json_error

account_security_bp = Blueprint("account_security", __name__)


def result(data=None):
    return jsonify({"success": True, "data": data or {}})


def security_route(*, authenticated=False):
    def decorate(function):
        @wraps(function)
        def wrapped(*args, **kwargs):
            payload, error = get_json_object_payload()
            if error is not None:
                return error
            if not security.rollout_time():
                return json_error("FEATURE_UNAVAILABLE", "Email verification is not active yet.", 403)
            try:
                user = get_user_by_id(get_jwt_identity()) if authenticated else None
                return result(function(payload, user, *args, **kwargs))
            except security.SendLimitError as error:
                db.session.rollback()
                return json_error("SEND_LIMIT", str(error), 429)
            except security.DeliveryError as error:
                db.session.rollback()
                return json_error("EMAIL_DELIVERY_FAILED", str(error), 503)
            except (ValueError, IntegrityError) as error:
                db.session.rollback()
                message = str(error) if isinstance(error, ValueError) else "Email or username is already registered."
                return json_error("ACCOUNT_SECURITY_ERROR", message, 400)
        return jwt_required()(wrapped) if authenticated else wrapped
    return decorate


@account_security_bp.get("/auth/flow")
def flow_status():
    return result({"verification_enabled": security.rollout_time() is not None})


@account_security_bp.post("/auth/registration/request")
@security_route()
def request_registration(data, _user):
    management, registration = security.begin_registration(data.get("email"), request.remote_addr)
    return {"management": management, "email": registration.email,
            "expires_at": security.aware(registration.expires_at).isoformat()}


@account_security_bp.post("/auth/registration/manage")
@security_route()
def manage_registration(data, _user):
    security.manage_registration(data.get("management"), request.remote_addr, data.get("email"))


@account_security_bp.post("/auth/links/inspect")
@security_route()
def inspect_link(data, _user):
    purpose = data.get("purpose")
    if purpose not in ("register", "email_change", "verify_email", "reset_password"):
        raise security.SecurityError("Invalid link.")
    token = security.locked_token(data.get("token"), purpose)
    if purpose == "register":
        from app.models import PendingRegistration
        registration = db.session.get(PendingRegistration, token.registration_id)
        if not registration or registration.completed_at or security.now() >= security.aware(registration.expires_at) or registration.email != token.email:
            raise security.SecurityError("Registration expired.")
        return {"email": token.email, "suggested_username": security.suggested_username(),
                "registration_expires_at": security.aware(registration.expires_at).isoformat()}
    return {"email": token.email}


@account_security_bp.post("/auth/registration/complete")
@security_route()
def complete_registration(data, _user):
    security.complete_registration(data.get("token"), data.get("username"), data.get("password"), data.get("confirmation"))


@account_security_bp.post("/auth/email/request")
@security_route(authenticated=True)
def request_email(data, user):
    security.request_email_change(user, data.get("email"), data.get("current_password"), request.remote_addr)


@account_security_bp.post("/auth/email/verify")
@security_route(authenticated=True)
def request_verification(_data, user):
    security.request_current_verification(user, request.remote_addr)


@account_security_bp.post("/auth/email/confirm")
@security_route()
def confirm_email(data, _user):
    security.confirm_email(data.get("token"), data.get("purpose"))


@account_security_bp.post("/auth/password/request")
@security_route()
def request_reset(data, _user):
    # Invalid syntax is still a validation error, independent of account existence.
    security.request_reset(data.get("email"), request.remote_addr)


@account_security_bp.post("/auth/password/reset")
@security_route()
def reset_password(data, _user):
    security.complete_reset(data.get("token"), data.get("password"), data.get("confirmation"))
