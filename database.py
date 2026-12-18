# Connection to the SQLite database and creation of the demo data.
import os
import sqlite3

from flask import current_app, g
from werkzeug.security import generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def get_db():
    # One connection per request, stored in Flask's "g" object
    if "db" not in g:
        g.db = sqlite3.connect(current_app.config["DATABASE"], isolation_level=None)
        g.db.row_factory = sqlite3.Row          # rows work like dicts: row["title"]
        g.db.execute("PRAGMA foreign_keys = ON")  # SQLite checks foreign keys only when asked
    return g.db


def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def run_sql_file(db, name):
    with open(os.path.join(BASE_DIR, name), encoding="utf-8") as file:
        db.executescript(file.read())


def init_db():
    # Creates all tables again and fills them with demo data
    db = get_db()
    run_sql_file(db, "schema.sql")
    run_sql_file(db, "seed.sql")

    admin_password = os.environ.get("ADMIN_PASSWORD", "admin12345")
    users = [
        ("admin", "admin@campus.kz", admin_password, 2000, "Site administrator.", "admin"),
        ("aruzhan", "aruzhan@campus.kz", "student12345", 2004, "Second-year student, loves live music.", "user"),
        ("dias", "dias@campus.kz", "student12345", 2003, "Plays basketball for the campus team.", "user"),
    ]
    for username, email, password, year, about, role in users:
        db.execute(
            "INSERT INTO users (username, email, password_hash, year_of_birth, about, role) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (username, email, generate_password_hash(password), year, about, role),
        )

    # Demo registrations and reviews for the past concerts (ids from seed.sql)
    db.executescript("""
        INSERT INTO registrations (user_id, event_id) VALUES (2, 5), (3, 5), (2, 6), (3, 7), (2, 1);
        INSERT INTO reviews (user_id, event_id, rating, text) VALUES
            (2, 5, 5, 'Amazing light show and great sound.'),
            (3, 5, 4, 'Good concert, the hall was a bit crowded.'),
            (2, 6, 5, 'Dora was fantastic, I knew every song.');
    """)
