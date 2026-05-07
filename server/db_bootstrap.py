"""Ensure MySQL database exists before SQLAlchemy create_all()."""
from __future__ import annotations

import re

import pymysql
from sqlalchemy.engine.url import make_url


def ensure_mysql_database(database_uri: str) -> bool:
    """
    If URI is MySQL, connect without a schema and CREATE DATABASE IF NOT EXISTS.
    Returns True if MySQL bootstrap ran, False for other drivers (e.g. SQLite).
    """
    if not database_uri.startswith("mysql"):
        return False
    u = make_url(database_uri)
    dbname = u.database
    if not dbname:
        return True
    safe = dbname.replace("`", "")
    if not re.fullmatch(r"[A-Za-z0-9_]+", safe):
        raise ValueError("Database name in URI must be letters, digits, or underscore only")
    conn = pymysql.connect(
        host=u.host or "localhost",
        port=u.port or 3306,
        user=u.username or "root",
        password=u.password or "",
    )
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{safe}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        conn.commit()
    finally:
        conn.close()
    return True

