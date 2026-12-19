"""Configuration loader for GiftGuard AI.
Loads optional .env file using Python standard library (zero external deps).
"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = BASE_DIR / "backend"
FRONTEND_DIR = BASE_DIR / "frontend"
DATA_DIR = BACKEND_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"


def _load_dotenv(env_path: Path) -> None:
    if not env_path.exists():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
    except OSError:
        pass


_load_dotenv(BASE_DIR / ".env")

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))
APP_ENV = os.environ.get("APP_ENV", "development")
SESSION_TTL_HOURS = int(os.environ.get("SESSION_TTL_HOURS", "24"))
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"

DB_BACKEND = os.environ.get("DB_BACKEND", "sqlite").lower()
SQLITE_PATH = Path(os.environ.get("SQLITE_PATH", str(DATA_DIR / "giftguard.db")))
if not SQLITE_PATH.is_absolute():
    SQLITE_PATH = BASE_DIR / SQLITE_PATH

AWS_REGION = os.environ.get("AWS_REGION", "ap-south-1")
AWS_ACCESS_KEY_ID = os.environ.get("AWS_ACCESS_KEY_ID", "")
AWS_SECRET_ACCESS_KEY = os.environ.get("AWS_SECRET_ACCESS_KEY", "")
BEDROCK_MODEL_ID = os.environ.get(
    "BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"
)
COGNITO_USER_POOL_ID = os.environ.get("COGNITO_USER_POOL_ID", "")
COGNITO_CLIENT_ID = os.environ.get("COGNITO_CLIENT_ID", "")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

MAX_UPLOAD_BYTES = 2 * 1024 * 1024  # 2 MB
ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
SESSION_COOKIE_NAME = "giftguard_session"


def get_integration_status() -> dict:
    """Return non-secret integration mode flags for dashboards and settings."""
    bedrock_ready = bool(AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and BEDROCK_MODEL_ID)
    gemini_ready = bool(GEMINI_API_KEY)
    cognito_ready = bool(COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID)
    return {
        "ai_mode": "bedrock" if bedrock_ready else ("gemini" if gemini_ready else "demo"),
        "ai_label": (
            "Amazon Bedrock Live"
            if bedrock_ready
            else ("Gemini Live" if gemini_ready else "Demo Mode (Sample AI Engine)")
        ),
        "bedrock_configured": bedrock_ready,
        "cognito_configured": cognito_ready,
        "dynamodb_configured": DB_BACKEND == "dynamodb",
        "mysql_configured": DB_BACKEND == "mysql",
        "db_backend": DB_BACKEND,
        "aws_region": AWS_REGION,
    }
