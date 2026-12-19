"""SQLite database initialization and connection helpers for GiftGuard AI."""
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from .config import DATA_DIR, SQLITE_PATH, UPLOAD_DIR


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def ensure_dirs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)


def connect() -> sqlite3.Connection:
    ensure_dirs()
    conn = sqlite3.connect(str(SQLITE_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def get_db():
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS organisers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organiser_id INTEGER NOT NULL,
    event_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    organisation TEXT NOT NULL,
    event_date TEXT NOT NULL,
    exchange_deadline TEXT NOT NULL,
    min_budget INTEGER NOT NULL,
    max_budget INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    wishes_locked INTEGER NOT NULL DEFAULT 0,
    matching_completed INTEGER NOT NULL DEFAULT 0,
    matched_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (organiser_id) REFERENCES organisers(id) ON DELETE CASCADE,
    CHECK (max_budget >= min_budget),
    CHECK (min_budget >= 0)
);

CREATE TABLE IF NOT EXISTS participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    full_name TEXT NOT NULL,
    org_id TEXT NOT NULL,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    anonymous_name TEXT NOT NULL,
    avatar_emoji TEXT NOT NULL DEFAULT '🎁',
    avatar_color TEXT NOT NULL DEFAULT '#164233',
    budget INTEGER,
    preferences TEXT NOT NULL DEFAULT '',
    registration_status TEXT NOT NULL DEFAULT 'Registered',
    exchange_status TEXT NOT NULL DEFAULT 'Pending',
    reveal_opened INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    UNIQUE (event_id, org_id),
    UNIQUE (event_id, phone),
    UNIQUE (event_id, anonymous_name),
    CHECK (exchange_status IN ('Pending', 'Buying', 'Wrapped', 'Exchanged'))
);

CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_id INTEGER NOT NULL UNIQUE,
    event_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    image_filename TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    giver_id INTEGER NOT NULL UNIQUE,
    receiver_id INTEGER NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (giver_id) REFERENCES participants(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES participants(id) ON DELETE CASCADE,
    CHECK (giver_id != receiver_id)
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK (role IN ('organiser', 'participant')),
    user_id INTEGER NOT NULL,
    event_id INTEGER,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER,
    actor_role TEXT NOT NULL,
    actor_id INTEGER,
    action TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_organiser ON events(organiser_id);
CREATE INDEX IF NOT EXISTS idx_events_code ON events(event_code);
CREATE INDEX IF NOT EXISTS idx_participants_event ON participants(event_id);
CREATE INDEX IF NOT EXISTS idx_assignments_event ON assignments(event_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_logs(event_id);
"""


def init_db() -> None:
    ensure_dirs()
    with get_db() as conn:
        conn.executescript(SCHEMA_SQL)


def log_audit(conn: sqlite3.Connection, actor_role: str, actor_id, action: str, details: str = "", event_id=None) -> None:
    conn.execute(
        """
        INSERT INTO audit_logs (event_id, actor_role, actor_id, action, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (event_id, actor_role, actor_id, action, details[:500], utc_now_iso()),
    )
