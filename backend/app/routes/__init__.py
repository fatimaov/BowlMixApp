from app.routes.demo import public_demo_bp
from app.routes.auth import auth_bp
from app.routes.account_security import account_security_bp
from app.routes.oauth_google import oauth_google_bp, install_oauth_log_filter
from app.routes.ai import ai_bp
from app.routes.bowls import bowls_bp
from app.routes.categories import categories_bp
from app.routes.ingredients import ingredients_bp
from app.routes.saved_bowls import saved_bowls_bp
from app.routes.swagger import SWAGGER_URL, openapi_docs_bp, swagger_ui_bp


def register_blueprints(app):
    install_oauth_log_filter()
    app.register_blueprint(oauth_google_bp)
    app.register_blueprint(public_demo_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(account_security_bp, url_prefix="/api")
    app.register_blueprint(ai_bp, url_prefix="/api")
    app.register_blueprint(bowls_bp, url_prefix="/api")
    app.register_blueprint(categories_bp, url_prefix="/api")
    app.register_blueprint(ingredients_bp, url_prefix="/api")
    app.register_blueprint(saved_bowls_bp, url_prefix="/api")
    app.register_blueprint(openapi_docs_bp, url_prefix="")
    app.register_blueprint(swagger_ui_bp, url_prefix=SWAGGER_URL)
