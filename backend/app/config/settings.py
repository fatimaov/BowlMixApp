import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


def get_bool_env(name, default=False):
    value = os.getenv(name)

    if value is None:
        return default

    return value.strip().lower() in {"1", "true", "yes", "on"}


def get_database_url():
    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise RuntimeError(
            "DATABASE_URL must be set to a PostgreSQL connection string."
        )

    if not database_url.startswith(("postgresql://", "postgresql+psycopg2://")):
        raise RuntimeError("DATABASE_URL must use a PostgreSQL connection string.")

    return database_url


class Config:
    SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "dev-flask-secret-key")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-key")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=30)
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
    ACCOUNT_EMAIL_MODE = os.getenv("ACCOUNT_EMAIL_MODE", "gmail")
    ACCOUNT_MAILBOX_DIR = os.getenv("ACCOUNT_MAILBOX_DIR", "")
    ACCOUNT_EMAIL_PER_MINUTE = int(os.getenv("ACCOUNT_EMAIL_PER_MINUTE", "1"))
    ACCOUNT_EMAIL_PER_HOUR = int(os.getenv("ACCOUNT_EMAIL_PER_HOUR", "5"))
    ACCOUNT_EMAIL_IP_PER_15_MINUTES = int(os.getenv("ACCOUNT_EMAIL_IP_PER_15_MINUTES", "10"))
    GMAIL_CLIENT_ID = os.getenv("GMAIL_CLIENT_ID")
    GMAIL_CLIENT_SECRET = os.getenv("GMAIL_CLIENT_SECRET")
    GMAIL_REFRESH_TOKEN = os.getenv("GMAIL_REFRESH_TOKEN")
    GMAIL_OAUTH_SETUP_ENABLED = get_bool_env("GMAIL_OAUTH_SETUP_ENABLED")
    GMAIL_OAUTH_TOKEN_FILE = os.getenv("GMAIL_OAUTH_TOKEN_FILE", "")
    SQLALCHEMY_DATABASE_URI = get_database_url()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    ENABLE_SWAGGER_TRY_OUT = get_bool_env(
        "ENABLE_SWAGGER_TRY_OUT",
        default=os.getenv("FLASK_ENV", "").strip().lower() == "development",
    )
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
    RATELIMIT_STORAGE_URI = os.getenv(
        "RATELIMIT_STORAGE_URI",
        "memory://",
    )
    RATELIMIT_APPLICATION = os.getenv(
        "RATELIMIT_APPLICATION",
        "200 per hour",
    )
