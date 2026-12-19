"""GiftGuard AI - Full-Stack REST API & Static Web Server.

Runs with Python 3.10+ standard library (zero external pip installs required).
Features:
  - Strict role-based access control (Organiser vs Participant)
  - PBKDF2-HMAC-SHA256 password hashing with per-user salts
  - Server-side hashed session tokens via HttpOnly, SameSite=Lax cookies
  - Full SQLite persistence with foreign keys and unique constraints
  - Strict privacy isolation (participants never receive peer PII or full matches)
  - Safe file uploads with size, extension, and magic-byte validation + auth checks
  - Indian-market AI Gift Recommendations & Unique Festive Alias Generator
"""
import base64
import csv
import io
import json
import mimetypes
import re
import secrets
import sqlite3
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from .ai_service import (
    CATEGORIES,
    generate_gift_recommendations,
    generate_unique_anonymous_identity,
)
from .auth import (
    build_clear_cookie,
    build_session_cookie,
    create_session,
    extract_token_from_headers,
    generate_event_code,
    get_session_from_token,
    hash_password,
    normalize_phone,
    revoke_session,
    revoke_user_sessions,
    validate_email,
    validate_password_strength,
    validate_phone,
    verify_password,
)
from .config import (
    ALLOWED_IMAGE_EXTENSIONS,
    FRONTEND_DIR,
    HOST,
    MAX_UPLOAD_BYTES,
    PORT,
    UPLOAD_DIR,
    get_integration_status,
)
from .db import get_db, init_db, log_audit, utc_now_iso
from .matching import generate_secret_santa_pairs
from .seed import seed_demo_data

EXCHANGE_STATUSES = {"Pending", "Buying", "Wrapped", "Exchanged"}
SAFE_FILENAME_RE = re.compile(r"^[a-f0-9]{24}\.(png|jpg|jpeg|webp|gif)$")


def _detect_image_ext(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return ".gif"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def _save_base64_image(data_url: str) -> tuple[str | None, str | None]:
    if not data_url:
        return None, None
    match = re.match(r"^data:image/(png|jpeg|jpg|webp|gif);base64,(.+)$", data_url, re.S)
    if not match:
        return None, "Invalid image format. Please upload PNG, JPG, WEBP, or GIF."
    raw_b64 = match.group(2)
    try:
        binary = base64.b64decode(raw_b64, validate=True)
    except Exception:
        return None, "Corrupted image data."
    if len(binary) > MAX_UPLOAD_BYTES:
        return None, "Image must be 2 MB or smaller."
    detected_ext = _detect_image_ext(binary)
    if not detected_ext or detected_ext not in ALLOWED_IMAGE_EXTENSIONS:
        return None, "Unsupported or invalid image file signature."
    filename = f"{secrets.token_hex(12)}{detected_ext}"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / filename).write_bytes(binary)
    return filename, None


def _csv_safe(value) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def _safe_event_public(row) -> dict:
    return {
        "event_code": row["event_code"],
        "name": row["name"],
        "organisation": row["organisation"],
        "event_date": row["event_date"],
        "exchange_deadline": row["exchange_deadline"],
        "min_budget": row["min_budget"],
        "max_budget": row["max_budget"],
        "description": row["description"],
        "wishes_locked": bool(row["wishes_locked"]),
        "matching_completed": bool(row["matching_completed"]),
    }


def _safe_event_organiser(row, stats=None) -> dict:
    data = {
        "id": row["id"],
        "organiser_id": row["organiser_id"],
        "event_code": row["event_code"],
        "name": row["name"],
        "organisation": row["organisation"],
        "event_date": row["event_date"],
        "exchange_deadline": row["exchange_deadline"],
        "min_budget": row["min_budget"],
        "max_budget": row["max_budget"],
        "description": row["description"],
        "wishes_locked": bool(row["wishes_locked"]),
        "matching_completed": bool(row["matching_completed"]),
        "matched_at": row["matched_at"],
        "created_at": row["created_at"],
    }
    if stats is not None:
        data["stats"] = stats
    return data


def _compute_event_stats(conn, event_id: int) -> dict:
    total = conn.execute(
        "SELECT COUNT(*) AS c FROM participants WHERE event_id = ?", (event_id,)
    ).fetchone()["c"]
    registered = conn.execute(
        "SELECT COUNT(*) AS c FROM participants WHERE event_id = ? AND registration_status = 'Registered'",
        (event_id,),
    ).fetchone()["c"]
    wishes_submitted = conn.execute(
        "SELECT COUNT(*) AS c FROM wishes WHERE event_id = ?", (event_id,)
    ).fetchone()["c"]
    matched_count = conn.execute(
        "SELECT COUNT(*) AS c FROM assignments WHERE event_id = ?", (event_id,)
    ).fetchone()["c"]
    status_rows = conn.execute(
        """
        SELECT exchange_status, COUNT(*) AS c
        FROM participants WHERE event_id = ?
        GROUP BY exchange_status
        """,
        (event_id,),
    ).fetchall()
    breakdown = {"Pending": 0, "Buying": 0, "Wrapped": 0, "Exchanged": 0}
    for r in status_rows:
        if r["exchange_status"] in breakdown:
            breakdown[r["exchange_status"]] = r["c"]
    return {
        "total_participants": total,
        "registered_participants": registered,
        "wishes_submitted": wishes_submitted,
        "wishes_pending": max(0, total - wishes_submitted),
        "matches_count": matched_count,
        "matching_completed": matched_count > 0 and matched_count == total,
        "exchange_breakdown": breakdown,
        "exchanged_count": breakdown["Exchanged"],
    }


class GiftGuardHandler(BaseHTTPRequestHandler):
    server_version = "GiftGuardAI/1.0"

    def log_message(self, fmt, *args):
        # Quiet clean access logging without leaking secrets/query tokens
        sys.stderr.write(f"[GiftGuard] {self.address_string()} - {fmt % args}\n")

    def _add_security_headers(self, content_type: str | None = None):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        if content_type and content_type.startswith("text/html"):
            self.send_header(
                "Content-Security-Policy",
                "default-src 'self'; "
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                "font-src 'self' https://fonts.gstatic.com data:; "
                "img-src 'self' data: blob:; "
                "script-src 'self'; "
                "connect-src 'self'; "
                "frame-ancestors 'none';",
            )

    def _send_json(self, status: int, payload: dict, extra_headers: dict | None = None):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self._add_security_headers("application/json")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def _send_text(self, status: int, text: str, content_type: str, extra_headers: dict | None = None):
        raw = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self._add_security_headers(content_type)
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> tuple[dict | None, str | None]:
        length_hdr = self.headers.get("Content-Length")
        if not length_hdr:
            return {}, None
        try:
            length = int(length_hdr)
        except ValueError:
            return None, "Invalid Content-Length header."
        if length > 4 * 1024 * 1024:
            return None, "Request payload too large."
        raw = self.rfile.read(length)
        if not raw:
            return {}, None
        try:
            data = json.loads(raw.decode("utf-8"))
            if not isinstance(data, dict):
                return None, "JSON body must be an object."
            return data, None
        except Exception:
            return None, "Malformed JSON payload."

    def _require_auth(self, conn, expected_role: str | None = None):
        token = extract_token_from_headers(self.headers)
        session = get_session_from_token(conn, token)
        if not session:
            self._send_json(401, {"error": "Authentication required. Please sign in."})
            return None
        if expected_role and session["role"] != expected_role:
            self._send_json(
                403,
                {
                    "error": f"Access denied. This endpoint is strictly for {expected_role} accounts."
                },
            )
            return None
        return session

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        try:
            if path.startswith("/api/"):
                self._route_api_get(path, qs)
            else:
                self._serve_static(path)
        except Exception as exc:
            sys.stderr.write(f"[GiftGuard ERROR] GET {path}: {exc}\n")
            self._send_json(500, {"error": "Internal server error."})

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            self._route_api_post(path)
        except Exception as exc:
            sys.stderr.write(f"[GiftGuard ERROR] POST {path}: {exc}\n")
            self._send_json(500, {"error": "Internal server error."})

    def do_PUT(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            self._route_api_put(path)
        except Exception as exc:
            sys.stderr.write(f"[GiftGuard ERROR] PUT {path}: {exc}\n")
            self._send_json(500, {"error": "Internal server error."})

    def do_PATCH(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            self._route_api_patch(path)
        except Exception as exc:
            sys.stderr.write(f"[GiftGuard ERROR] PATCH {path}: {exc}\n")
            self._send_json(500, {"error": "Internal server error."})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            self._route_api_delete(path)
        except Exception as exc:
            sys.stderr.write(f"[GiftGuard ERROR] DELETE {path}: {exc}\n")
            self._send_json(500, {"error": "Internal server error."})

    # ---------- Static File Serving ----------
    def _serve_static(self, req_path: str):
        clean_path = unquote(req_path.split("?", 1)[0])
        if clean_path in ("/", ""):
            target = FRONTEND_DIR / "index.html"
        else:
            rel = clean_path.lstrip("/")
            candidate = (FRONTEND_DIR / rel).resolve()
            if not str(candidate).startswith(str(FRONTEND_DIR.resolve())):
                self._send_json(403, {"error": "Forbidden"})
                return
            if candidate.is_file():
                target = candidate
            else:
                # SPA fallback for deep links without file extension
                if "." in Path(rel).name:
                    self._send_json(404, {"error": "Asset not found."})
                    return
                target = FRONTEND_DIR / "index.html"

        if not target.is_file():
            self._send_json(404, {"error": "Frontend files not found."})
            return

        content_type, _ = mimetypes.guess_type(str(target))
        if not content_type:
            content_type = "application/octet-stream"
        if target.suffix == ".js":
            content_type = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            content_type = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            content_type = "text/html; charset=utf-8"
        elif target.suffix == ".svg":
            content_type = "image/svg+xml"

        raw = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        if target.suffix in (".html",):
            self.send_header("Cache-Control", "no-cache")
        else:
            self.send_header("Cache-Control", "public, max-age=300")
        self._add_security_headers(content_type)
        self.end_headers()
        self.wfile.write(raw)

    # ---------- GET API Routes ----------
    def _route_api_get(self, path: str, qs: dict):
        if path == "/api/health":
            return self._send_json(
                200,
                {
                    "status": "ok",
                    "app": "GiftGuard AI",
                    "integrations": get_integration_status(),
                    "categories": CATEGORIES,
                },
            )

        if path == "/api/events/validate-code":
            code = (qs.get("code", [""])[0] or "").strip().upper()
            if not code:
                return self._send_json(400, {"valid": False, "error": "Please enter an event code."})
            with get_db() as conn:
                ev = conn.execute(
                    "SELECT * FROM events WHERE UPPER(event_code) = ?", (code,)
                ).fetchone()
                if not ev:
                    return self._send_json(
                        404,
                        {"valid": False, "error": "Invalid event code. Please check with your organiser."},
                    )
                return self._send_json(
                    200, {"valid": True, "event": _safe_event_public(ev)}
                )

        if path.startswith("/api/uploads/"):
            filename = path[len("/api/uploads/"):]
            return self._handle_get_upload(filename)

        if path == "/api/auth/me":
            with get_db() as conn:
                token = extract_token_from_headers(self.headers)
                session = get_session_from_token(conn, token)
                if not session:
                    return self._send_json(200, {"authenticated": False, "user": None, "role": None})
                if session["role"] == "organiser":
                    row = conn.execute(
                        "SELECT id, full_name, email, phone, created_at FROM organisers WHERE id = ?",
                        (session["user_id"],),
                    ).fetchone()
                    if not row:
                        return self._send_json(200, {"authenticated": False, "user": None, "role": None})
                    return self._send_json(
                        200,
                        {
                            "authenticated": True,
                            "role": "organiser",
                            "user": dict(row),
                            "integrations": get_integration_status(),
                        },
                    )
                row = conn.execute(
                    """
                    SELECT p.id, p.event_id, p.full_name, p.org_id, p.phone,
                           p.anonymous_name, p.avatar_emoji, p.avatar_color,
                           p.budget, p.preferences, p.exchange_status, p.reveal_opened,
                           p.created_at,
                           e.name AS event_name, e.event_code, e.organisation,
                           e.event_date, e.exchange_deadline, e.min_budget, e.max_budget,
                           e.wishes_locked, e.matching_completed
                    FROM participants p
                    JOIN events e ON e.id = p.event_id
                    WHERE p.id = ?
                    """,
                    (session["user_id"],),
                ).fetchone()
                if not row:
                    return self._send_json(200, {"authenticated": False, "user": None, "role": None})
                user = dict(row)
                user["wishes_locked"] = bool(user["wishes_locked"])
                user["matching_completed"] = bool(user["matching_completed"])
                user["reveal_opened"] = bool(user["reveal_opened"])
                return self._send_json(
                    200,
                    {
                        "authenticated": True,
                        "role": "participant",
                        "user": user,
                        "integrations": get_integration_status(),
                    },
                )

        # Organiser GET routes
        if path == "/api/organiser/events":
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                rows = conn.execute(
                    "SELECT * FROM events WHERE organiser_id = ? ORDER BY created_at DESC, id DESC",
                    (session["user_id"],),
                ).fetchall()
                events = [
                    _safe_event_organiser(r, _compute_event_stats(conn, r["id"]))
                    for r in rows
                ]
                return self._send_json(200, {"events": events})

        m = re.match(r"^/api/organiser/events/(\d+)$", path)
        if m:
            event_id = int(m.group(1))
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                stats = _compute_event_stats(conn, event_id)
                audits = conn.execute(
                    """
                    SELECT action, details, actor_role, created_at
                    FROM audit_logs WHERE event_id = ?
                    ORDER BY id DESC LIMIT 12
                    """,
                    (event_id,),
                ).fetchall()
                return self._send_json(
                    200,
                    {
                        "event": _safe_event_organiser(ev, stats),
                        "activity": [dict(a) for a in audits],
                    },
                )

        m = re.match(r"^/api/organiser/events/(\d+)/participants$", path)
        if m:
            event_id = int(m.group(1))
            search = (qs.get("search", [""])[0] or "").strip().lower()
            wish_filter = (qs.get("wish_status", [""])[0] or "").strip()
            ex_filter = (qs.get("exchange_status", [""])[0] or "").strip()
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                rows = conn.execute(
                    """
                    SELECT p.id, p.full_name, p.org_id, p.phone,
                           p.anonymous_name, p.avatar_emoji, p.avatar_color,
                           p.budget, p.preferences, p.registration_status,
                           p.exchange_status, p.reveal_opened, p.created_at,
                           w.description AS wish_description,
                           w.category AS wish_category,
                           w.image_filename AS wish_image,
                           w.updated_at AS wish_updated_at,
                           r.full_name AS assigned_real_name,
                           r.anonymous_name AS assigned_alias,
                           r.avatar_emoji AS assigned_emoji
                    FROM participants p
                    LEFT JOIN wishes w ON w.participant_id = p.id
                    LEFT JOIN assignments a ON a.giver_id = p.id
                    LEFT JOIN participants r ON r.id = a.receiver_id
                    WHERE p.event_id = ?
                    ORDER BY p.created_at ASC, p.id ASC
                    """,
                    (event_id,),
                ).fetchall()
                participants = []
                for row in rows:
                    wish_status = "Submitted" if row["wish_description"] else "Pending"
                    if wish_filter and wish_filter != "All" and wish_status != wish_filter:
                        continue
                    if ex_filter and ex_filter != "All" and row["exchange_status"] != ex_filter:
                        continue
                    if search:
                        haystack = " ".join(
                            [
                                row["full_name"],
                                row["org_id"],
                                row["phone"],
                                row["anonymous_name"],
                                row["wish_description"] or "",
                            ]
                        ).lower()
                        if search not in haystack:
                            continue
                    participants.append(
                        {
                            "id": row["id"],
                            "full_name": row["full_name"],
                            "org_id": row["org_id"],
                            "phone": row["phone"],
                            "anonymous_name": row["anonymous_name"],
                            "avatar_emoji": row["avatar_emoji"],
                            "avatar_color": row["avatar_color"],
                            "budget": row["budget"],
                            "preferences": row["preferences"],
                            "registration_status": row["registration_status"],
                            "exchange_status": row["exchange_status"],
                            "reveal_opened": bool(row["reveal_opened"]),
                            "wish_status": wish_status,
                            "wish": (
                                {
                                    "description": row["wish_description"],
                                    "category": row["wish_category"],
                                    "image_url": (
                                        f"/api/uploads/{row['wish_image']}"
                                        if row["wish_image"]
                                        else None
                                    ),
                                    "updated_at": row["wish_updated_at"],
                                }
                                if row["wish_description"]
                                else None
                            ),
                            "assigned_to": (
                                {
                                    "real_name": row["assigned_real_name"],
                                    "anonymous_name": row["assigned_alias"],
                                    "avatar_emoji": row["assigned_emoji"],
                                }
                                if row["assigned_alias"]
                                else None
                            ),
                            "created_at": row["created_at"],
                        }
                    )
                return self._send_json(
                    200,
                    {
                        "event": _safe_event_organiser(ev, _compute_event_stats(conn, event_id)),
                        "participants": participants,
                    },
                )

        m = re.match(r"^/api/organiser/events/(\d+)/matches$", path)
        if m:
            event_id = int(m.group(1))
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                rows = conn.execute(
                    """
                    SELECT a.id, a.created_at,
                           g.id AS giver_id, g.full_name AS giver_name,
                           g.org_id AS giver_org_id, g.anonymous_name AS giver_alias,
                           g.avatar_emoji AS giver_emoji, g.avatar_color AS giver_color,
                           g.exchange_status, g.reveal_opened, g.budget AS giver_budget,
                           r.id AS receiver_id, r.full_name AS receiver_name,
                           r.org_id AS receiver_org_id, r.anonymous_name AS receiver_alias,
                           r.avatar_emoji AS receiver_emoji, r.avatar_color AS receiver_color,
                           w.description AS receiver_wish, w.category AS receiver_wish_category
                    FROM assignments a
                    JOIN participants g ON g.id = a.giver_id
                    JOIN participants r ON r.id = a.receiver_id
                    LEFT JOIN wishes w ON w.participant_id = r.id
                    WHERE a.event_id = ?
                    ORDER BY g.full_name ASC
                    """,
                    (event_id,),
                ).fetchall()
                matches = []
                for r in rows:
                    matches.append(
                        {
                            "id": r["id"],
                            "created_at": r["created_at"],
                            "exchange_status": r["exchange_status"],
                            "reveal_opened": bool(r["reveal_opened"]),
                            "giver": {
                                "id": r["giver_id"],
                                "full_name": r["giver_name"],
                                "org_id": r["giver_org_id"],
                                "anonymous_name": r["giver_alias"],
                                "avatar_emoji": r["giver_emoji"],
                                "avatar_color": r["giver_color"],
                                "budget": r["giver_budget"],
                            },
                            "receiver": {
                                "id": r["receiver_id"],
                                "full_name": r["receiver_name"],
                                "org_id": r["receiver_org_id"],
                                "anonymous_name": r["receiver_alias"],
                                "avatar_emoji": r["receiver_emoji"],
                                "avatar_color": r["receiver_color"],
                                "wish": r["receiver_wish"],
                                "wish_category": r["receiver_wish_category"],
                            },
                        }
                    )
                return self._send_json(
                    200,
                    {
                        "event": _safe_event_organiser(ev, _compute_event_stats(conn, event_id)),
                        "matches": matches,
                    },
                )

        m = re.match(r"^/api/organiser/events/(\d+)/export$", path)
        if m:
            event_id = int(m.group(1))
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                rows = conn.execute(
                    """
                    SELECT p.full_name, p.org_id, p.phone, p.anonymous_name,
                           p.budget, p.exchange_status,
                           COALESCE(w.description, '') AS wish_desc,
                           COALESCE(w.category, '') AS wish_cat,
                           COALESCE(r.full_name, 'Not Matched') AS assigned_real,
                           COALESCE(r.anonymous_name, 'Not Matched') AS assigned_alias
                    FROM participants p
                    LEFT JOIN wishes w ON w.participant_id = p.id
                    LEFT JOIN assignments a ON a.giver_id = p.id
                    LEFT JOIN participants r ON r.id = a.receiver_id
                    WHERE p.event_id = ?
                    ORDER BY p.full_name ASC
                    """,
                    (event_id,),
                ).fetchall()
                buf = io.StringIO()
                writer = csv.writer(buf)
                writer.writerow(
                    [
                        "Full Name",
                        "Org/College ID",
                        "Phone",
                        "Secret Santa Alias",
                        "Budget (INR)",
                        "Wish Status",
                        "Wish Category",
                        "Wish Description",
                        "Assigned Recipient (Real)",
                        "Assigned Recipient (Alias)",
                        "Exchange Status",
                    ]
                )
                for r in rows:
                    writer.writerow(
                        [
                            _csv_safe(r["full_name"]),
                            _csv_safe(r["org_id"]),
                            _csv_safe(r["phone"]),
                            _csv_safe(r["anonymous_name"]),
                            _csv_safe(r["budget"] or ""),
                            "Submitted" if r["wish_desc"] else "Pending",
                            _csv_safe(r["wish_cat"]),
                            _csv_safe(r["wish_desc"]),
                            _csv_safe(r["assigned_real"]),
                            _csv_safe(r["assigned_alias"]),
                            _csv_safe(r["exchange_status"]),
                        ]
                    )
                safe_code = re.sub(r"[^A-Za-z0-9\-]", "", ev["event_code"])
                return self._send_text(
                    200,
                    buf.getvalue(),
                    "text/csv; charset=utf-8",
                    {
                        "Content-Disposition": f'attachment; filename="giftguard-{safe_code}.csv"'
                    },
                )

        # Participant GET routes (strict privacy isolation!)
        if path == "/api/participant/dashboard":
            with get_db() as conn:
                session = self._require_auth(conn, "participant")
                if not session:
                    return
                p = self._get_participant_self(conn, session["user_id"])
                if not p:
                    return
                ev = conn.execute(
                    "SELECT * FROM events WHERE id = ?", (p["event_id"],)
                ).fetchone()
                wish = conn.execute(
                    "SELECT description, category, image_filename, created_at, updated_at FROM wishes WHERE participant_id = ?",
                    (p["id"],),
                ).fetchone()
                assigned_alias = None
                if ev["matching_completed"]:
                    rec = conn.execute(
                        """
                        SELECT r.anonymous_name, r.avatar_emoji, r.avatar_color
                        FROM assignments a
                        JOIN participants r ON r.id = a.receiver_id
                        WHERE a.giver_id = ? AND a.event_id = ?
                        """,
                        (p["id"], p["event_id"]),
                    ).fetchone()
                    if rec:
                        assigned_alias = {
                            "anonymous_name": rec["anonymous_name"],
                            "avatar_emoji": rec["avatar_emoji"],
                            "avatar_color": rec["avatar_color"],
                        }
                return self._send_json(
                    200,
                    {
                        "participant": {
                            "id": p["id"],
                            "full_name": p["full_name"],
                            "org_id": p["org_id"],
                            "phone": p["phone"],
                            "anonymous_name": p["anonymous_name"],
                            "avatar_emoji": p["avatar_emoji"],
                            "avatar_color": p["avatar_color"],
                            "budget": p["budget"],
                            "preferences": p["preferences"],
                            "exchange_status": p["exchange_status"],
                            "reveal_opened": bool(p["reveal_opened"]),
                        },
                        "event": _safe_event_public(ev),
                        "wish": (
                            {
                                "status": "Submitted",
                                "description": wish["description"],
                                "category": wish["category"],
                                "image_url": (
                                    f"/api/uploads/{wish['image_filename']}"
                                    if wish["image_filename"]
                                    else None
                                ),
                                "created_at": wish["created_at"],
                                "updated_at": wish["updated_at"],
                            }
                            if wish
                            else {"status": "Pending"}
                        ),
                        "matching_completed": bool(ev["matching_completed"]),
                        "assigned_recipient": assigned_alias,
                        "integrations": get_integration_status(),
                    },
                )

        if path == "/api/participant/wish":
            with get_db() as conn:
                session = self._require_auth(conn, "participant")
                if not session:
                    return
                p = self._get_participant_self(conn, session["user_id"])
                if not p:
                    return
                ev = conn.execute(
                    "SELECT wishes_locked FROM events WHERE id = ?", (p["event_id"],)
                ).fetchone()
                wish = conn.execute(
                    "SELECT description, category, image_filename, created_at, updated_at FROM wishes WHERE participant_id = ?",
                    (p["id"],),
                ).fetchone()
                return self._send_json(
                    200,
                    {
                        "wishes_locked": bool(ev["wishes_locked"]),
                        "categories": CATEGORIES,
                        "wish": (
                            {
                                "status": "Submitted",
                                "description": wish["description"],
                                "category": wish["category"],
                                "image_url": (
                                    f"/api/uploads/{wish['image_filename']}"
                                    if wish["image_filename"]
                                    else None
                                ),
                                "created_at": wish["created_at"],
                                "updated_at": wish["updated_at"],
                            }
                            if wish
                            else None
                        ),
                    },
                )

        if path == "/api/participant/reveal":
            with get_db() as conn:
                session = self._require_auth(conn, "participant")
                if not session:
                    return
                p = self._get_participant_self(conn, session["user_id"])
                if not p:
                    return
                ev = conn.execute(
                    "SELECT * FROM events WHERE id = ?", (p["event_id"],)
                ).fetchone()
                if not ev["matching_completed"]:
                    return self._send_json(
                        200,
                        {
                            "matched": False,
                            "event": _safe_event_public(ev),
                            "message": "Your organiser has not generated Secret Santa matches yet.",
                        },
                    )
                # Privacy-safe SQL query: NEVER selects receiver's full_name, org_id, or phone!
                rec = conn.execute(
                    """
                    SELECT r.anonymous_name, r.avatar_emoji, r.avatar_color, r.preferences,
                           w.description AS wish_description,
                           w.category AS wish_category,
                           w.image_filename AS wish_image
                    FROM assignments a
                    JOIN participants r ON r.id = a.receiver_id
                    LEFT JOIN wishes w ON w.participant_id = r.id
                    WHERE a.giver_id = ? AND a.event_id = ?
                    """,
                    (p["id"], p["event_id"]),
                ).fetchone()
                if not rec:
                    return self._send_json(
                        200,
                        {
                            "matched": False,
                            "event": _safe_event_public(ev),
                            "message": "No assignment found for your account yet. Please contact your organiser.",
                        },
                    )
                budget = p["budget"] or ev["max_budget"]
                ai_recs = generate_gift_recommendations(
                    budget=budget,
                    wish_text=rec["wish_description"] or "",
                    wish_category=rec["wish_category"] or "",
                    preferences=rec["preferences"] or "",
                    recipient_alias=rec["anonymous_name"],
                    count=5,
                )
                return self._send_json(
                    200,
                    {
                        "matched": True,
                        "reveal_opened": bool(p["reveal_opened"]),
                        "exchange_status": p["exchange_status"],
                        "budget": budget,
                        "event": _safe_event_public(ev),
                        "recipient": {
                            "anonymous_name": rec["anonymous_name"],
                            "avatar_emoji": rec["avatar_emoji"],
                            "avatar_color": rec["avatar_color"],
                            "preferences": rec["preferences"],
                            "wish": (
                                {
                                    "description": rec["wish_description"],
                                    "category": rec["wish_category"],
                                    "image_url": (
                                        f"/api/uploads/{rec['wish_image']}"
                                        if rec["wish_image"]
                                        else None
                                    ),
                                }
                                if rec["wish_description"]
                                else None
                            ),
                        },
                        "recommendations": ai_recs,
                    },
                )

        return self._send_json(404, {"error": "API endpoint not found."})

    # ---------- POST API Routes ----------
    def _route_api_post(self, path: str):
        body, err = self._read_json()
        if err:
            return self._send_json(400, {"error": err})

        if path == "/api/auth/logout":
            token = extract_token_from_headers(self.headers)
            with get_db() as conn:
                revoke_session(conn, token)
            return self._send_json(
                200,
                {"ok": True},
                {"Set-Cookie": build_clear_cookie()},
            )

        if path == "/api/organiser/register":
            full_name = (body.get("full_name") or "").strip()
            email = (body.get("email") or "").strip().lower()
            phone = normalize_phone(body.get("phone") or "")
            password = body.get("password") or ""

            if len(full_name) < 2 or len(full_name) > 120:
                return self._send_json(400, {"error": "Please enter your full name (2–120 characters)."})
            if not validate_email(email):
                return self._send_json(400, {"error": "Please enter a valid email address."})
            if not validate_phone(phone):
                return self._send_json(400, {"error": "Please enter a valid phone number."})
            ok, msg = validate_password_strength(password)
            if not ok:
                return self._send_json(400, {"error": msg})

            with get_db() as conn:
                if conn.execute("SELECT 1 FROM organisers WHERE email = ?", (email,)).fetchone():
                    return self._send_json(409, {"error": "An organiser account with this email already exists."})
                cur = conn.execute(
                    """
                    INSERT INTO organisers (full_name, email, phone, password_hash, created_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (full_name, email, phone, hash_password(password), utc_now_iso()),
                )
                org_id = cur.lastrowid
                token = create_session(conn, "organiser", org_id)
                log_audit(conn, "organiser", org_id, "ORGANISER_REGISTERED", email)
                return self._send_json(
                    201,
                    {
                        "role": "organiser",
                        "user": {
                            "id": org_id,
                            "full_name": full_name,
                            "email": email,
                            "phone": phone,
                        },
                    },
                    {"Set-Cookie": build_session_cookie(token)},
                )

        if path == "/api/organiser/login":
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            if not email or not password:
                return self._send_json(400, {"error": "Email and password are required."})
            with get_db() as conn:
                row = conn.execute(
                    "SELECT id, full_name, email, phone, password_hash FROM organisers WHERE email = ?",
                    (email,),
                ).fetchone()
                if not row or not verify_password(password, row["password_hash"]):
                    return self._send_json(401, {"error": "Invalid organiser email or password."})
                token = create_session(conn, "organiser", row["id"])
                return self._send_json(
                    200,
                    {
                        "role": "organiser",
                        "user": {
                            "id": row["id"],
                            "full_name": row["full_name"],
                            "email": row["email"],
                            "phone": row["phone"],
                        },
                    },
                    {"Set-Cookie": build_session_cookie(token)},
                )

        if path == "/api/participant/register":
            full_name = (body.get("full_name") or "").strip()
            org_id_val = (body.get("org_id") or "").strip().upper()
            phone = normalize_phone(body.get("phone") or "")
            password = body.get("password") or ""
            event_code = (body.get("event_code") or "").strip().upper()
            preferences = (body.get("preferences") or "").strip()[:300]

            if not event_code:
                return self._send_json(400, {"error": "Unique event code is required."})
            if len(full_name) < 2 or len(full_name) > 120:
                return self._send_json(400, {"error": "Please enter your full name."})
            if len(org_id_val) < 2 or len(org_id_val) > 64:
                return self._send_json(400, {"error": "Please enter your college or organisation ID."})
            if not validate_phone(phone):
                return self._send_json(400, {"error": "Please enter a valid phone number."})
            ok, msg = validate_password_strength(password)
            if not ok:
                return self._send_json(400, {"error": msg})

            with get_db() as conn:
                ev = conn.execute(
                    "SELECT * FROM events WHERE UPPER(event_code) = ?", (event_code,)
                ).fetchone()
                if not ev:
                    return self._send_json(
                        404, {"error": "Invalid event code. Please verify it with your organiser."}
                    )
                if ev["matching_completed"]:
                    return self._send_json(
                        409,
                        {"error": "Matching has already been completed for this event. New registrations are closed."},
                    )
                if conn.execute(
                    "SELECT 1 FROM participants WHERE event_id = ? AND phone = ?",
                    (ev["id"], phone),
                ).fetchone():
                    return self._send_json(
                        409, {"error": "This phone number is already registered in this event."}
                    )
                if conn.execute(
                    "SELECT 1 FROM participants WHERE event_id = ? AND org_id = ?",
                    (ev["id"], org_id_val),
                ).fetchone():
                    return self._send_json(
                        409, {"error": "This college/organisation ID is already registered in this event."}
                    )

                identity = generate_unique_anonymous_identity(conn, ev["id"])
                default_budget = int((ev["min_budget"] + ev["max_budget"]) / 2)
                cur = conn.execute(
                    """
                    INSERT INTO participants (
                        event_id, full_name, org_id, phone, password_hash,
                        anonymous_name, avatar_emoji, avatar_color, budget,
                        preferences, registration_status, exchange_status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Registered', 'Pending', ?)
                    """,
                    (
                        ev["id"],
                        full_name,
                        org_id_val,
                        phone,
                        hash_password(password),
                        identity["anonymous_name"],
                        identity["avatar_emoji"],
                        identity["avatar_color"],
                        default_budget,
                        preferences,
                        utc_now_iso(),
                    ),
                )
                pid = cur.lastrowid
                token = create_session(conn, "participant", pid, ev["id"])
                log_audit(
                    conn,
                    "participant",
                    pid,
                    "PARTICIPANT_REGISTERED",
                    f"Assigned alias {identity['anonymous_name']}",
                    ev["id"],
                )
                return self._send_json(
                    201,
                    {
                        "role": "participant",
                        "ai_mode": identity["ai_mode"],
                        "user": {
                            "id": pid,
                            "event_id": ev["id"],
                            "full_name": full_name,
                            "org_id": org_id_val,
                            "phone": phone,
                            "anonymous_name": identity["anonymous_name"],
                            "avatar_emoji": identity["avatar_emoji"],
                            "avatar_color": identity["avatar_color"],
                            "budget": default_budget,
                            "preferences": preferences,
                            "event_code": ev["event_code"],
                            "event_name": ev["name"],
                        },
                        "event": _safe_event_public(ev),
                    },
                    {"Set-Cookie": build_session_cookie(token)},
                )

        if path == "/api/participant/login":
            event_code = (body.get("event_code") or "").strip().upper()
            identifier = (body.get("identifier") or body.get("phone") or "").strip()
            password = body.get("password") or ""
            if not event_code or not identifier or not password:
                return self._send_json(
                    400, {"error": "Event code, phone/ID, and password are required."}
                )
            norm_phone = normalize_phone(identifier)
            norm_id = identifier.upper()
            with get_db() as conn:
                ev = conn.execute(
                    "SELECT * FROM events WHERE UPPER(event_code) = ?", (event_code,)
                ).fetchone()
                if not ev:
                    return self._send_json(401, {"error": "Invalid event code or login credentials."})
                row = conn.execute(
                    """
                    SELECT * FROM participants
                    WHERE event_id = ? AND (phone = ? OR UPPER(org_id) = ?)
                    """,
                    (ev["id"], norm_phone, norm_id),
                ).fetchone()
                if not row or not verify_password(password, row["password_hash"]):
                    return self._send_json(401, {"error": "Invalid event code or login credentials."})
                token = create_session(conn, "participant", row["id"], ev["id"])
                return self._send_json(
                    200,
                    {
                        "role": "participant",
                        "user": {
                            "id": row["id"],
                            "event_id": ev["id"],
                            "full_name": row["full_name"],
                            "org_id": row["org_id"],
                            "phone": row["phone"],
                            "anonymous_name": row["anonymous_name"],
                            "avatar_emoji": row["avatar_emoji"],
                            "avatar_color": row["avatar_color"],
                            "budget": row["budget"],
                            "preferences": row["preferences"],
                            "event_code": ev["event_code"],
                            "event_name": ev["name"],
                        },
                    },
                    {"Set-Cookie": build_session_cookie(token)},
                )

        if path == "/api/organiser/events":
            return self._handle_create_event(body)

        m = re.match(r"^/api/organiser/events/(\d+)/match$", path)
        if m:
            return self._handle_generate_matches(int(m.group(1)), body)

        if path == "/api/participant/wish":
            return self._handle_submit_wish(body)

        if path == "/api/participant/reveal/opened":
            with get_db() as conn:
                session = self._require_auth(conn, "participant")
                if not session:
                    return
                conn.execute(
                    "UPDATE participants SET reveal_opened = 1 WHERE id = ?",
                    (session["user_id"],),
                )
                return self._send_json(200, {"ok": True})

        if path == "/api/participant/recommendations":
            return self._handle_recommendations(body)

        return self._send_json(404, {"error": "API endpoint not found."})

    # ---------- PUT API Routes ----------
    def _route_api_put(self, path: str):
        body, err = self._read_json()
        if err:
            return self._send_json(400, {"error": err})

        if path == "/api/participant/budget":
            return self._handle_update_budget(body)

        if path == "/api/participant/wish":
            return self._handle_update_wish(body)

        if path == "/api/participant/profile":
            return self._handle_update_participant_profile(body)

        if path == "/api/participant/password":
            return self._handle_change_password("participant", body)

        if path == "/api/organiser/profile":
            return self._handle_update_organiser_profile(body)

        if path == "/api/organiser/password":
            return self._handle_change_password("organiser", body)

        return self._send_json(404, {"error": "API endpoint not found."})

    # ---------- PATCH API Routes ----------
    def _route_api_patch(self, path: str):
        body, err = self._read_json()
        if err:
            return self._send_json(400, {"error": err})

        m = re.match(r"^/api/organiser/events/(\d+)$", path)
        if m:
            event_id = int(m.group(1))
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                fields = []
                params = []
                if "wishes_locked" in body:
                    val = 1 if body["wishes_locked"] else 0
                    fields.append("wishes_locked = ?")
                    params.append(val)
                    log_audit(
                        conn,
                        "organiser",
                        session["user_id"],
                        "WISHES_LOCKED" if val else "WISHES_UNLOCKED",
                        "Wish submissions lock toggled",
                        event_id,
                    )
                for col in ("name", "organisation", "event_date", "exchange_deadline", "description"):
                    if col in body and isinstance(body[col], str):
                        val = body[col].strip()
                        if col in ("name", "organisation") and len(val) < 2:
                            return self._send_json(400, {"error": f"{col.title()} cannot be empty."})
                        fields.append(f"{col} = ?")
                        params.append(val[:600])
                if "min_budget" in body or "max_budget" in body:
                    min_b = int(body.get("min_budget", ev["min_budget"]))
                    max_b = int(body.get("max_budget", ev["max_budget"]))
                    if min_b < 50 or max_b < min_b or max_b > 100000:
                        return self._send_json(400, {"error": "Please enter a valid INR budget range."})
                    fields.extend(["min_budget = ?", "max_budget = ?"])
                    params.extend([min_b, max_b])
                if fields:
                    params.append(event_id)
                    conn.execute(
                        f"UPDATE events SET {', '.join(fields)} WHERE id = ?",
                        tuple(params),
                    )
                updated = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
                return self._send_json(
                    200,
                    {"event": _safe_event_organiser(updated, _compute_event_stats(conn, event_id))},
                )

        m = re.match(r"^/api/organiser/events/(\d+)/participants/(\d+)$", path)
        if m:
            event_id, pid = int(m.group(1)), int(m.group(2))
            status = (body.get("exchange_status") or "").strip()
            if status not in EXCHANGE_STATUSES:
                return self._send_json(400, {"error": "Invalid exchange status."})
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                p = conn.execute(
                    "SELECT id, anonymous_name FROM participants WHERE id = ? AND event_id = ?",
                    (pid, event_id),
                ).fetchone()
                if not p:
                    return self._send_json(404, {"error": "Participant not found in this event."})
                conn.execute(
                    "UPDATE participants SET exchange_status = ? WHERE id = ?",
                    (status, pid),
                )
                log_audit(
                    conn,
                    "organiser",
                    session["user_id"],
                    "STATUS_UPDATED",
                    f"{p['anonymous_name']} -> {status}",
                    event_id,
                )
                return self._send_json(200, {"ok": True, "exchange_status": status})

        if path == "/api/participant/exchange-status":
            status = (body.get("exchange_status") or "").strip()
            if status not in EXCHANGE_STATUSES:
                return self._send_json(400, {"error": "Invalid exchange status."})
            with get_db() as conn:
                session = self._require_auth(conn, "participant")
                if not session:
                    return
                conn.execute(
                    "UPDATE participants SET exchange_status = ? WHERE id = ?",
                    (status, session["user_id"]),
                )
                log_audit(
                    conn,
                    "participant",
                    session["user_id"],
                    "GIFT_PROGRESS_UPDATED",
                    f"Marked gift as {status}",
                    session["event_id"],
                )
                return self._send_json(200, {"ok": True, "exchange_status": status})

        return self._send_json(404, {"error": "API endpoint not found."})

    # ---------- DELETE API Routes ----------
    def _route_api_delete(self, path: str):
        m = re.match(r"^/api/organiser/events/(\d+)$", path)
        if m:
            event_id = int(m.group(1))
            with get_db() as conn:
                session = self._require_auth(conn, "organiser")
                if not session:
                    return
                ev = self._get_owned_event(conn, event_id, session["user_id"])
                if not ev:
                    return
                conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
                return self._send_json(200, {"ok": True})
        return self._send_json(404, {"error": "API endpoint not found."})

    # ---------- Action Handlers ----------
    def _get_owned_event(self, conn, event_id: int, organiser_id: int):
        ev = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not ev:
            self._send_json(404, {"error": "Event not found."})
            return None
        if ev["organiser_id"] != organiser_id:
            self._send_json(403, {"error": "Only the organiser who created this event can manage it."})
            return None
        return ev

    def _get_participant_self(self, conn, participant_id: int):
        p = conn.execute("SELECT * FROM participants WHERE id = ?", (participant_id,)).fetchone()
        if not p:
            self._send_json(404, {"error": "Participant account not found."})
            return None
        return p

    def _handle_create_event(self, body: dict):
        name = (body.get("name") or "").strip()
        organisation = (body.get("organisation") or "").strip()
        event_date = (body.get("event_date") or "").strip()
        exchange_deadline = (body.get("exchange_deadline") or "").strip()
        description = (body.get("description") or "").strip()[:600]
        try:
            min_budget = int(body.get("min_budget"))
            max_budget = int(body.get("max_budget"))
        except (TypeError, ValueError):
            return self._send_json(400, {"error": "Minimum and maximum budgets must be valid numbers in ₹."})

        if len(name) < 3 or len(name) > 150:
            return self._send_json(400, {"error": "Event name must be 3–150 characters."})
        if len(organisation) < 2 or len(organisation) > 150:
            return self._send_json(400, {"error": "Organisation/college name is required."})
        if not event_date or not exchange_deadline:
            return self._send_json(400, {"error": "Event date and gift exchange deadline are required."})
        if min_budget < 50 or max_budget < min_budget or max_budget > 100000:
            return self._send_json(
                400, {"error": "Please enter a valid INR budget range (minimum ₹50, max ≥ min)."}
            )

        with get_db() as conn:
            session = self._require_auth(conn, "organiser")
            if not session:
                return
            event_code = generate_event_code(conn)
            cur = conn.execute(
                """
                INSERT INTO events (
                    organiser_id, event_code, name, organisation,
                    event_date, exchange_deadline, min_budget, max_budget,
                    description, wishes_locked, matching_completed, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
                """,
                (
                    session["user_id"],
                    event_code,
                    name,
                    organisation,
                    event_date,
                    exchange_deadline,
                    min_budget,
                    max_budget,
                    description,
                    utc_now_iso(),
                ),
            )
            ev_id = cur.lastrowid
            log_audit(
                conn,
                "organiser",
                session["user_id"],
                "EVENT_CREATED",
                f"Created {name} ({event_code})",
                ev_id,
            )
            ev = conn.execute("SELECT * FROM events WHERE id = ?", (ev_id,)).fetchone()
            return self._send_json(
                201,
                {"event": _safe_event_organiser(ev, _compute_event_stats(conn, ev_id))},
            )

    def _handle_generate_matches(self, event_id: int, body: dict):
        regenerate = bool(body.get("regenerate", False))
        lock_wishes = body.get("lock_wishes", True)
        with get_db() as conn:
            session = self._require_auth(conn, "organiser")
            if not session:
                return
            ev = self._get_owned_event(conn, event_id, session["user_id"])
            if not ev:
                return
            if ev["matching_completed"] and not regenerate:
                return self._send_json(
                    409,
                    {"error": "Matches have already been generated for this event. Pass regenerate=true to reshuffle."},
                )
            rows = conn.execute(
                "SELECT id FROM participants WHERE event_id = ? ORDER BY id ASC",
                (event_id,),
            ).fetchall()
            ids = [r["id"] for r in rows]
            try:
                pairs = generate_secret_santa_pairs(ids)
            except ValueError as exc:
                return self._send_json(400, {"error": str(exc)})

            now = utc_now_iso()
            conn.execute("DELETE FROM assignments WHERE event_id = ?", (event_id,))
            conn.execute(
                "UPDATE participants SET reveal_opened = 0, exchange_status = 'Pending' WHERE event_id = ?",
                (event_id,),
            )
            conn.executemany(
                """
                INSERT INTO assignments (event_id, giver_id, receiver_id, created_at)
                VALUES (?, ?, ?, ?)
                """,
                [(event_id, g, r, now) for g, r in pairs],
            )
            conn.execute(
                """
                UPDATE events
                SET matching_completed = 1, matched_at = ?, wishes_locked = ?
                WHERE id = ?
                """,
                (now, 1 if lock_wishes else ev["wishes_locked"], event_id),
            )
            log_audit(
                conn,
                "organiser",
                session["user_id"],
                "MATCHES_REGENERATED" if regenerate else "MATCHES_GENERATED",
                f"Assigned {len(pairs)} confidential pairs",
                event_id,
            )
            updated = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
            return self._send_json(
                200,
                {
                    "ok": True,
                    "pairs_count": len(pairs),
                    "event": _safe_event_organiser(updated, _compute_event_stats(conn, event_id)),
                },
            )

    def _handle_submit_wish(self, body: dict):
        description = (body.get("description") or "").strip()
        category = (body.get("category") or "General").strip()
        image_data = body.get("image_data") or ""

        if len(description) < 5 or len(description) > 1000:
            return self._send_json(400, {"error": "Please describe your gift wish (5–1000 characters)."})
        if category not in CATEGORIES and category != "General":
            category = "General"

        with get_db() as conn:
            session = self._require_auth(conn, "participant")
            if not session:
                return
            p = self._get_participant_self(conn, session["user_id"])
            if not p:
                return
            ev = conn.execute(
                "SELECT wishes_locked FROM events WHERE id = ?", (p["event_id"],)
            ).fetchone()
            if ev["wishes_locked"]:
                return self._send_json(
                    403, {"error": "Wish submissions have been locked by your organiser."}
                )
            existing = conn.execute(
                "SELECT id FROM wishes WHERE participant_id = ?", (p["id"],)
            ).fetchone()
            if existing:
                return self._send_json(
                    409,
                    {"error": "You have already submitted your one wish. You can edit it until wishes are locked."},
                )
            filename = None
            if image_data:
                filename, img_err = _save_base64_image(image_data)
                if img_err:
                    return self._send_json(400, {"error": img_err})
            now = utc_now_iso()
            conn.execute(
                """
                INSERT INTO wishes (participant_id, event_id, description, category, image_filename, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (p["id"], p["event_id"], description, category, filename, now, now),
            )
            log_audit(
                conn,
                "participant",
                p["id"],
                "WISH_SUBMITTED",
                f"{p['anonymous_name']} submitted wish ({category})",
                p["event_id"],
            )
            return self._send_json(
                201,
                {
                    "wish": {
                        "status": "Submitted",
                        "description": description,
                        "category": category,
                        "image_url": f"/api/uploads/{filename}" if filename else None,
                        "created_at": now,
                        "updated_at": now,
                    }
                },
            )

    def _handle_update_wish(self, body: dict):
        description = (body.get("description") or "").strip()
        category = (body.get("category") or "General").strip()
        image_data = body.get("image_data")
        remove_image = bool(body.get("remove_image", False))

        if len(description) < 5 or len(description) > 1000:
            return self._send_json(400, {"error": "Please describe your gift wish (5–1000 characters)."})
        if category not in CATEGORIES and category != "General":
            category = "General"

        with get_db() as conn:
            session = self._require_auth(conn, "participant")
            if not session:
                return
            p = self._get_participant_self(conn, session["user_id"])
            if not p:
                return
            ev = conn.execute(
                "SELECT wishes_locked FROM events WHERE id = ?", (p["event_id"],)
            ).fetchone()
            if ev["wishes_locked"]:
                return self._send_json(
                    403, {"error": "Wish submissions are locked by your organiser and can no longer be edited."}
                )
            existing = conn.execute(
                "SELECT id, image_filename, created_at FROM wishes WHERE participant_id = ?",
                (p["id"],),
            ).fetchone()
            if not existing:
                return self._send_json(404, {"error": "No submitted wish found to edit."})

            filename = existing["image_filename"]
            if remove_image:
                filename = None
            elif image_data:
                new_file, img_err = _save_base64_image(image_data)
                if img_err:
                    return self._send_json(400, {"error": img_err})
                filename = new_file

            now = utc_now_iso()
            conn.execute(
                """
                UPDATE wishes
                SET description = ?, category = ?, image_filename = ?, updated_at = ?
                WHERE id = ?
                """,
                (description, category, filename, now, existing["id"]),
            )
            return self._send_json(
                200,
                {
                    "wish": {
                        "status": "Submitted",
                        "description": description,
                        "category": category,
                        "image_url": f"/api/uploads/{filename}" if filename else None,
                        "created_at": existing["created_at"],
                        "updated_at": now,
                    }
                },
            )

    def _handle_update_budget(self, body: dict):
        try:
            budget = int(body.get("budget"))
        except (TypeError, ValueError):
            return self._send_json(400, {"error": "Please enter a valid budget amount in ₹."})
        if budget < 100 or budget > 100000:
            return self._send_json(400, {"error": "Budget must be between ₹100 and ₹1,00,000."})
        preferences = body.get("preferences")
        with get_db() as conn:
            session = self._require_auth(conn, "participant")
            if not session:
                return
            if isinstance(preferences, str):
                conn.execute(
                    "UPDATE participants SET budget = ?, preferences = ? WHERE id = ?",
                    (budget, preferences.strip()[:300], session["user_id"]),
                )
            else:
                conn.execute(
                    "UPDATE participants SET budget = ? WHERE id = ?",
                    (budget, session["user_id"]),
                )
            return self._send_json(200, {"ok": True, "budget": budget})

    def _handle_recommendations(self, body: dict):
        with get_db() as conn:
            session = self._require_auth(conn, "participant")
            if not session:
                return
            p = self._get_participant_self(conn, session["user_id"])
            if not p:
                return
            ev = conn.execute(
                "SELECT max_budget, matching_completed FROM events WHERE id = ?",
                (p["event_id"],),
            ).fetchone()
            try:
                budget = int(body.get("budget") or p["budget"] or ev["max_budget"])
            except (TypeError, ValueError):
                return self._send_json(400, {"error": "Budget must be a valid INR amount."})
            if budget < 100 or budget > 100000:
                return self._send_json(400, {"error": "Budget must be between ₹100 and ₹1,00,000."})

            # Save participant's chosen budget if requested
            if body.get("save_budget", True):
                conn.execute(
                    "UPDATE participants SET budget = ? WHERE id = ?",
                    (budget, p["id"]),
                )

            extra_prefs = (body.get("preferences") or "").strip()[:300]
            selected_category = (body.get("category") or "").strip()
            exclude_ids = body.get("exclude_ids") or []
            if not isinstance(exclude_ids, list):
                exclude_ids = []

            recipient_alias = None
            wish_text = ""
            wish_category = selected_category
            prefs_to_use = extra_prefs or p["preferences"]

            if ev["matching_completed"]:
                # Privacy-safe lookup: ONLY anonymous alias, wish, and preferences!
                rec = conn.execute(
                    """
                    SELECT r.anonymous_name, r.preferences,
                           w.description AS wish_description,
                           w.category AS wish_category
                    FROM assignments a
                    JOIN participants r ON r.id = a.receiver_id
                    LEFT JOIN wishes w ON w.participant_id = r.id
                    WHERE a.giver_id = ? AND a.event_id = ?
                    """,
                    (p["id"], p["event_id"]),
                ).fetchone()
                if rec:
                    recipient_alias = rec["anonymous_name"]
                    wish_text = rec["wish_description"] or ""
                    wish_category = selected_category or rec["wish_category"] or ""
                    prefs_to_use = f"{rec['preferences'] or ''} {extra_prefs}".strip()

            result = generate_gift_recommendations(
                budget=budget,
                wish_text=wish_text,
                wish_category=wish_category,
                preferences=prefs_to_use,
                exclude_ids=[str(x) for x in exclude_ids[:20]],
                count=6,
                recipient_alias=recipient_alias,
            )
            return self._send_json(200, result)

    def _handle_update_participant_profile(self, body: dict):
        full_name = (body.get("full_name") or "").strip()
        phone = normalize_phone(body.get("phone") or "")
        preferences = (body.get("preferences") or "").strip()[:300]
        if len(full_name) < 2 or len(full_name) > 120:
            return self._send_json(400, {"error": "Please enter a valid full name."})
        if not validate_phone(phone):
            return self._send_json(400, {"error": "Please enter a valid phone number."})
        with get_db() as conn:
            session = self._require_auth(conn, "participant")
            if not session:
                return
            p = self._get_participant_self(conn, session["user_id"])
            if not p:
                return
            conflict = conn.execute(
                "SELECT 1 FROM participants WHERE event_id = ? AND phone = ? AND id != ?",
                (p["event_id"], phone, p["id"]),
            ).fetchone()
            if conflict:
                return self._send_json(409, {"error": "Another participant in this event already uses this phone number."})
            budget_val = p["budget"]
            if "budget" in body and body["budget"] not in (None, ""):
                try:
                    b = int(body["budget"])
                    if 100 <= b <= 100000:
                        budget_val = b
                except (TypeError, ValueError):
                    return self._send_json(400, {"error": "Budget must be a valid integer."})
            conn.execute(
                "UPDATE participants SET full_name = ?, phone = ?, preferences = ?, budget = ? WHERE id = ?",
                (full_name, phone, preferences, budget_val, p["id"]),
            )
            return self._send_json(
                200,
                {
                    "ok": True,
                    "user": {
                        "full_name": full_name,
                        "phone": phone,
                        "preferences": preferences,
                        "budget": budget_val,
                    },
                },
            )

    def _handle_update_organiser_profile(self, body: dict):
        full_name = (body.get("full_name") or "").strip()
        phone = normalize_phone(body.get("phone") or "")
        if len(full_name) < 2 or len(full_name) > 120:
            return self._send_json(400, {"error": "Please enter a valid full name."})
        if not validate_phone(phone):
            return self._send_json(400, {"error": "Please enter a valid phone number."})
        with get_db() as conn:
            session = self._require_auth(conn, "organiser")
            if not session:
                return
            conn.execute(
                "UPDATE organisers SET full_name = ?, phone = ? WHERE id = ?",
                (full_name, phone, session["user_id"]),
            )
            return self._send_json(200, {"ok": True, "user": {"full_name": full_name, "phone": phone}})

    def _handle_change_password(self, role: str, body: dict):
        current_pw = body.get("current_password") or ""
        new_pw = body.get("new_password") or ""
        ok, msg = validate_password_strength(new_pw)
        if not ok:
            return self._send_json(400, {"error": msg})
        table = "organisers" if role == "organiser" else "participants"
        with get_db() as conn:
            session = self._require_auth(conn, role)
            if not session:
                return
            row = conn.execute(
                f"SELECT id, password_hash FROM {table} WHERE id = ?",
                (session["user_id"],),
            ).fetchone()
            if not row or not verify_password(current_pw, row["password_hash"]):
                return self._send_json(401, {"error": "Current password is incorrect."})
            conn.execute(
                f"UPDATE {table} SET password_hash = ? WHERE id = ?",
                (hash_password(new_pw), session["user_id"]),
            )
            # Invalidate other sessions and issue a fresh token
            revoke_user_sessions(conn, role, session["user_id"])
            new_token = create_session(conn, role, session["user_id"], session.get("event_id"))
            return self._send_json(
                200,
                {"ok": True},
                {"Set-Cookie": build_session_cookie(new_token)},
            )

    def _handle_get_upload(self, filename: str):
        if not SAFE_FILENAME_RE.match(filename):
            return self._send_json(404, {"error": "File not found."})
        with get_db() as conn:
            session = self._require_auth(conn)
            if not session:
                return
            wish = conn.execute(
                "SELECT participant_id, event_id FROM wishes WHERE image_filename = ?",
                (filename,),
            ).fetchone()
            if not wish:
                return self._send_json(404, {"error": "Image not found."})
            allowed = False
            if session["role"] == "organiser":
                ev = conn.execute(
                    "SELECT organiser_id FROM events WHERE id = ?", (wish["event_id"],)
                ).fetchone()
                allowed = bool(ev and ev["organiser_id"] == session["user_id"])
            elif session["role"] == "participant":
                if wish["participant_id"] == session["user_id"]:
                    allowed = True
                else:
                    match = conn.execute(
                        """
                        SELECT 1 FROM assignments
                        WHERE giver_id = ? AND receiver_id = ? AND event_id = ?
                        """,
                        (session["user_id"], wish["participant_id"], wish["event_id"]),
                    ).fetchone()
                    allowed = bool(match)
            if not allowed:
                return self._send_json(403, {"error": "Access denied to this reference image."})

        target = (UPLOAD_DIR / filename).resolve()
        if not str(target).startswith(str(UPLOAD_DIR.resolve())) or not target.is_file():
            return self._send_json(404, {"error": "File not found."})
        content_type, _ = mimetypes.guess_type(str(target))
        raw = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type or "application/octet-stream")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "private, max-age=300")
        self._add_security_headers(content_type)
        self.end_headers()
        self.wfile.write(raw)


def run_server(host: str = HOST, port: int = PORT) -> None:
    init_db()
    seed_demo_data()
    server = ThreadingHTTPServer((host, port), GiftGuardHandler)
    status = get_integration_status()
    print(f"GiftGuard AI server running at http://{host}:{port}")
    print(f"AI Mode: {status['ai_label']} | DB Backend: {status['db_backend']}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down GiftGuard AI...")
        server.server_close()


if __name__ == "__main__":
    run_server()
