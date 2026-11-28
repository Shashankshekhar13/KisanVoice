"""Farmer profile and scan history persistence in SQLite."""
from datetime import datetime, timezone
import uuid

from app.core.db import get_conn, init_db
from app.schemas.profile import ProfileCreate


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_profile(data: ProfileCreate) -> dict:
    init_db()
    pid = uuid.uuid4().hex
    now = _now_iso()
    name = data.name.strip() if data.name and data.name.strip() else None
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO profiles (id, name, place, latitude, longitude, language, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (pid, name, data.place.strip(), data.latitude, data.longitude, data.language, now),
        )
    return {
        "id": pid,
        "name": name,
        "place": data.place.strip(),
        "latitude": data.latitude,
        "longitude": data.longitude,
        "language": data.language,
        "created_at": now,
    }


def get_profile(profile_id: str) -> dict | None:
    init_db()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM profiles WHERE id = ?", (profile_id,)).fetchone()
    return dict(row) if row else None


def delete_profile(profile_id: str) -> bool:
    init_db()
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
        conn.execute("DELETE FROM scans WHERE profile_id = ?", (profile_id,))
        return cur.rowcount > 0


def record_scan(
    profile_id: str | None,
    session_id: str | None,
    status: str,
    disease: str | None = None,
    label: str | None = None,
    confidence: float | None = None,
) -> str:
    init_db()
    scan_id = uuid.uuid4().hex
    now = _now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO scans (id, profile_id, session_id, status, disease, label, confidence, helpful, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)
            """,
            (scan_id, profile_id, session_id, status, disease, label, confidence, now),
        )
    return scan_id


def list_history(profile_id: str, limit: int = 50) -> list[dict]:
    init_db()
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, profile_id, session_id, status, disease, label, confidence, helpful, created_at
            FROM scans
            WHERE profile_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (profile_id, limit),
        ).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        if d["helpful"] is not None:
            d["helpful"] = bool(d["helpful"])
        out.append(d)
    return out


def set_scan_feedback(scan_id: str, helpful: bool) -> bool:
    init_db()
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE scans SET helpful = ? WHERE id = ?",
            (1 if helpful else 0, scan_id),
        )
        return cur.rowcount > 0
