"""SQLite connection and schema initialization for farmer profiles and scan history."""
import sqlite3
from pathlib import Path

from app.core.config import settings

BACKEND_DIR = Path(__file__).resolve().parents[2]


def _resolve_db_path() -> Path:
    p = Path(settings.db_path)
    return p if p.is_absolute() else BACKEND_DIR / p


def get_conn() -> sqlite3.Connection:
    db_file = _resolve_db_path()
    db_file.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_file), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id TEXT PRIMARY KEY,
                name TEXT,
                place TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                language TEXT NOT NULL DEFAULT 'en',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS scans (
                id TEXT PRIMARY KEY,
                profile_id TEXT,
                session_id TEXT,
                status TEXT NOT NULL,
                disease TEXT,
                label TEXT,
                confidence REAL,
                helpful INTEGER,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_scans_profile_created
                ON scans (profile_id, created_at DESC);
            """
        )
