from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    get_jwt_identity,
    verify_jwt_in_request,
)
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()


def rate_limit_identity():
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        user_id = None

    if user_id is not None:
        return f"user:{user_id}"

    return f"ip:{get_remote_address()}"


limiter = Limiter(rate_limit_identity)


@jwt.user_lookup_loader
def load_active_user(_jwt_header, jwt_data):
    # Import here to avoid a cycle with the auth service's database import.
    from app.services.auth_service import get_user_by_id

    return get_user_by_id(jwt_data.get("sub"))


@jwt.token_verification_loader
def verify_account_session(_header, claims):
    from app.services.account_security_service import (
        COMPATIBILITY, check_access, rollout_time, now,
    )
    from app.services.auth_service import get_user_by_id

    user = get_user_by_id(claims.get("sub"))
    if not user:
        return False
    version = claims.get("session_version")
    if version is None:
        launch = rollout_time()
        if user.session_version != 0:
            return False
        if launch and (now() >= launch + COMPATIBILITY or
                       not isinstance(claims.get("iat"), (int, float)) or
                       claims["iat"] >= launch.timestamp()):
            return False
    elif type(version) is not int or version != user.session_version:
        return False
    return check_access(user, start_grace=True)


@jwt.token_verification_failed_loader
def invalid_account_session(_header, _claims):
    return {"success": False, "error": {"code": "ACCOUNT_INACTIVE",
            "message": "This session is unavailable. Please log in again."}}, 401


@jwt.user_lookup_error_loader
def inactive_user_error(_jwt_header, _jwt_data):
    return {
        "success": False,
        "error": {
            "code": "ACCOUNT_INACTIVE",
            "message": "This account is unavailable. Please log in again.",
        },
    }, 401


def init_extensions(app):
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=False,
    )
    limiter.init_app(app)
