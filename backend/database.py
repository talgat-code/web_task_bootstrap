# Connection to the PostgreSQL database (Supabase).
# All SQL lives in the "database" folder, so the same files can be run
# from pgAdmin (Query Tool) or from here with "flask --app backend/app init-db".
import os

import psycopg
from flask import current_app, g
from psycopg.rows import dict_row

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL_DIR = os.path.join(PROJECT_DIR, "database")

# The order matters: tables first, then what uses them
SQL_FILES = ["1_tables.sql", "2_functions.sql", "3_security.sql", "4_seed.sql"]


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


def init_db():
    # Deletes all tables and creates them again with the demo data
    db = get_db()
    for name in SQL_FILES:
        with open(os.path.join(SQL_DIR, name), encoding="utf-8") as file:
            db.execute(file.read())


def tables_exist():
    row = get_db().execute("SELECT to_regclass('events') AS name").fetchone()
    return row["name"] is not None
