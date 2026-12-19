# Connection to the PostgreSQL database (Supabase) and creation of the demo data.
import os

import psycopg
from flask import current_app, g
from psycopg.rows import dict_row
from werkzeug.security import generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def get_db():
    # One connection per request, stored in Flask's "g" object
    if "db" not in g:
        g.db = psycopg.connect(
            current_app.config["DATABASE_URL"],
            autocommit=True,          # each query is saved at once, outside a transaction
            row_factory=dict_row,     # rows work like dicts: row["title"]
            prepare_threshold=None,   # the Supabase pooler does not allow prepared statements
        )
    return g.db


def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def run_sql_file(db, name):
    with open(os.path.join(BASE_DIR, name), encoding="utf-8") as file:
        db.execute(file.read())


def init_db():
    # Creates all tables again and fills them with demo data
    db = get_db()
    run_sql_file(db, "schema.sql")
    run_sql_file(db, "seed.sql")

    admin_password = os.environ.get("ADMIN_PASSWORD", "admin12345")
    demo_users = [
        {
            "username": "admin",
            "email": "admin@campus.kz",
            "password": admin_password,
            "year_of_birth": 2000,
            "about": "Site administrator.",
            "role": "admin",
        },
        {
            "username": "aruzhan",
            "email": "aruzhan@campus.kz",
            "password": "student12345",
            "year_of_birth": 2004,
            "about": "Second-year student, loves live music.",
            "role": "user",
        },
        {
            "username": "dias",
            "email": "dias@campus.kz",
            "password": "student12345",
            "year_of_birth": 2003,
            "about": "Plays basketball for the campus team.",
            "role": "user",
        },
    ]
    for user in demo_users:
        db.execute(
            """
            INSERT INTO users (username, email, password_hash, year_of_birth, about, role)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                user["username"],
                user["email"],
                generate_password_hash(user["password"]),
                user["year_of_birth"],
                user["about"],
                user["role"],
            ),
        )

    # Demo registrations and reviews. Users: 2 = aruzhan, 3 = dias.
    # Events (seed.sql): 1 = The Neighbourhood, 5 = Tyomny Prince, 6 = Dora, 7 = Madk1d.
    db.execute("""
        INSERT INTO registrations (user_id, event_id) VALUES
            (2, 5),
            (3, 5),
            (2, 6),
            (3, 7),
            (2, 1);

        INSERT INTO reviews (user_id, event_id, rating, text) VALUES
            (2, 5, 5, 'Amazing light show and great sound.'),
            (3, 5, 4, 'Good concert, the hall was a bit crowded.'),
            (2, 6, 5, 'Dora was fantastic, I knew every song.');
    """)


def tables_exist():
    row = get_db().execute("SELECT to_regclass('events') AS name").fetchone()
    return row["name"] is not None
