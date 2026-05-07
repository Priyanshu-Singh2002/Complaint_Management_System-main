"""Application configuration."""
import os

from dotenv import load_dotenv

load_dotenv()


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-change-me-in-production")
    # MySQL example: mysql+pymysql://user:pass@localhost:3306/dbname
    # Set DATABASE_URL or DATABASE_URI (either name works).
    SQLALCHEMY_DATABASE_URI = (
        os.environ.get("DATABASE_URL")
        or os.environ.get("DATABASE_URI")
        or "sqlite:///complaints.db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    # Default admin bootstrap (optional); use flask create-admin for real setups.
    ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@example.com")

    # Frontend integration (Option B: separate client app)
    # Example: http://localhost:5173
    FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "")

    # Cookie-based auth (Flask-Login). In dev, prefer a same-origin proxy from the
    # frontend dev server to avoid cross-site cookie issues.
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.environ.get("SESSION_COOKIE_SAMESITE", "Lax")
    SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "0") == "1"

