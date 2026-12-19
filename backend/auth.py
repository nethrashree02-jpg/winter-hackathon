"""Security, authentication, session, and validation helpers for GiftGuard AI."""
import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from http.cookies import SimpleCookie

from .config import COOKIE_SECURE, SESSION_COOKIE_NAME, SESSION_TTL_HOURS
from .db import utc_now_iso

PBKDF2_ITERATIONS = 260_000
EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^\+?[0-9][0-9\-\s]{7,15}$")
EVENT_CODE_RE = re.compile(r"^[A-Z0-9]{2,12}-[A-Z0-9]{2,12}-[0-9]{3,6}$")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations
        )
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def normalize_phone(phone: str) -> str:
    return re.sub(r"[\s\-]+", "", (phone or "").strip())


def validate_email(email: str) -> bool:
    return bool(email and len(email) <= 190 and EMAIL_RE.match(email.strip()))


def validate_phone(phone: str) -> bool:
    cleaned = (phone or "").strip()
    digits = re.sub(r"\D", "", cleaned)
    return bool(PHONE_RE.match(cleaned) and 8 <= len(digits) <= 15)


def validate_password_strength(password: str) -> tuple[bool, str]:
    if not isinstance(password, str) or len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        return False, "Password must contain at least one letter and one number."
    return True, ""


def generate_event_code(conn) -> str:
    """Generate a unique human-friendly event code like GIFT-XMAS-4829."""
    prefixes = ["GIFT", "STAR", "SNOW", "PINE", "BELL", "GOLD"]
    themes = ["XMAS", "NOEL", "YULE", "GLOW", "WISH", "JOY"]
    rng = secrets.SystemRandom()
    for _ in range(100):
        code = f"{rng.choice(prefixes)}-{rng.choice(themes)}-{rng.randint(1000, 9999)}"
        exists = conn.execute(
            "SELECT 1 FROM events WHERE event_code = ?", (code,)
        ).fetchone()
        if not exists:
            return code
    return f"GIFT-XMAS-{secrets.randbelow(899999) + 100000}"


def create_session(conn, role: str, user_id: int, event_id=None) -> str:
    token = secrets.token_urlsafe(32)
    token_hash = hash_token(token)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    expires = now + timedelta(hours=SESSION_TTL_HOURS)
    # Prune expired sessions opportunistically
    conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now.isoformat(),))
    conn.execute(
        """
        INSERT INTO sessions (token_hash, role, user_id, event_id, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (token_hash, role, user_id, event_id, now.isoformat(), expires.isoformat()),
    )
    return token


def revoke_session(conn, token: str) -> None:
    if not token:
        return
    conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))


def revoke_user_sessions(conn, role: str, user_id: int) -> None:
    conn.execute(
        "DELETE FROM sessions WHERE role = ? AND user_id = ?", (role, user_id)
    )


def get_session_from_token(conn, token: str):
    if not token:
        return None
    row = conn.execute(
        """
        SELECT token_hash, role, user_id, event_id, created_at, expires_at
        FROM sessions WHERE token_hash = ?
        """,
        (hash_token(token),),
    ).fetchone()
    if not row:
        return None
    if row["expires_at"] <= utc_now_iso():
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (row["token_hash"],))
        return None
    return dict(row)


def extract_token_from_headers(headers) -> str:
    auth_header = headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_header = headers.get("Cookie", "")
    if cookie_header:
        cookie = SimpleCookie()
        try:
            cookie.load(cookie_header)
            if SESSION_COOKIE_NAME in cookie:
                return cookie[SESSION_COOKIE_NAME].value
        except Exception:
            pass
    return ""


def build_session_cookie(token: str) -> str:
    max_age = SESSION_TTL_HOURS * 3600
    parts = [
        f"{SESSION_COOKIE_NAME}={token}",
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        f"Max-Age={max_age}",
    ]
    if COOKIE_SECURE:
        parts.append("Secure")
    return "; ".join(parts)


def build_clear_cookie() -> str:
    parts = [
        f"{SESSION_COOKIE_NAME}=",
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        "Max-Age=0",
    ]
    if COOKIE_SECURE:
        parts.append("Secure")
    return "; ".join(parts)
