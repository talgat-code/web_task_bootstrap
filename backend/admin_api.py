# Admin panel API: Create, Read, Update, Delete for all 5 tables.
# Instead of 20 almost equal functions, every table is described once in
# TABLES, and the four functions below work with any described table.
import re

import psycopg
from flask import Blueprint, jsonify, request
from werkzeug.security import generate_password_hash

from backend.database import get_db
from backend.helpers import admin_required, current_user, error

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

# Column types: text, longtext, int, datetime, choice, ref (foreign key), password.
# "required": the form may not leave it empty.
# A "ref" column shows a list of rows from "table", named by their "label" column.
TABLES = {
    "categories": {
        "title": "Categories",
        "columns": {
            "name": {"type": "text", "required": True},
            "description": {"type": "longtext"},
        },
    },
    "events": {
        "title": "Events",
        "columns": {
            "title": {"type": "text", "required": True},
            "category_id": {
                "type": "ref",
                "table": "categories",
                "label": "name",
                "required": True,
            },
            "artist": {"type": "text"},
            "description": {"type": "longtext", "required": True},
            "programme": {"type": "longtext"},
            "starts_at": {"type": "datetime", "required": True},
            "duration": {"type": "int", "required": True},
            "place": {"type": "text", "required": True},
            "address": {"type": "text"},
            "price": {"type": "int"},
            "age_limit": {"type": "int", "required": True},
            "capacity": {"type": "int", "required": True},
            "image": {"type": "text", "required": True},
        },
    },
    "users": {
        "title": "Users",
        "columns": {
            "username": {"type": "text", "required": True},
            "email": {"type": "text", "required": True},
            "password": {"type": "password"},
            "year_of_birth": {"type": "int", "required": True},
            "about": {"type": "longtext"},
            "photo": {"type": "text"},
            "role": {"type": "choice", "choices": ["user", "admin"], "required": True},
        },
    },
    "registrations": {
        "title": "Registrations",
        "columns": {
            "user_id": {
                "type": "ref",
                "table": "users",
                "label": "username",
                "required": True,
            },
            "event_id": {
                "type": "ref",
                "table": "events",
                "label": "title",
                "required": True,
            },
            "comment": {"type": "longtext"},
            "status": {"type": "choice", "choices": ["active", "cancelled"], "required": True},
        },
    },
    "reviews": {
        "title": "Reviews",
        "columns": {
            "user_id": {
                "type": "ref",
                "table": "users",
                "label": "username",
                "required": True,
            },
            "event_id": {
                "type": "ref",
                "table": "events",
                "label": "title",
                "required": True,
            },
            "rating": {"type": "int", "required": True},
            "text": {"type": "longtext", "required": True},
        },
    },
}

DATETIME_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$")


def clean_value(name, column, value):
    # Turns one form value into the right Python type.
    # Returns (value, None) or (None, error message).
    if value is None or str(value).strip() == "":
        if column.get("required"):
            return None, f"{name} is required."
        return None, None

    value = str(value).strip()
    kind = column["type"]
    if kind in ("int", "ref"):
        if not re.fullmatch(r"-?\d+", value):
            return None, f"{name} must be a whole number."
        return int(value), None
    if kind == "datetime" and not DATETIME_PATTERN.match(value):
        return None, f"{name} must look like 2027-07-25 19:00."
    if kind == "choice" and value not in column["choices"]:
        choices = ", ".join(column["choices"])
        return None, f"{name} must be one of: {choices}."
    return value, None


def read_form(table, is_new):
    # Collects the values of all columns from the JSON body
    values = {}
    for name, column in TABLES[table]["columns"].items():
        if column["type"] == "password":
            password = str(request.json.get(name, ""))
            if password == "" and not is_new:
                continue  # empty password on edit = keep the old one
            if len(password) < 8:
                return None, error("password must be at least 8 characters.", field=name)
            values["password_hash"] = generate_password_hash(password)
            continue

        value, problem = clean_value(name, column, request.json.get(name))
        if problem:
            return None, error(problem, field=name)
        values[name] = value
    return values, None


def save_rows(sql, params):
    # The database checks UNIQUE, CHECK and FOREIGN KEY rules and
    # we turn its error into a message the admin can understand
    try:
        return get_db().execute(sql, params), None
    except psycopg.IntegrityError as problem:
        return None, error(f"The database refused this: {problem}", 409)


def check_table(table):
    if table not in TABLES:
        return error("Unknown table.", 404)
    return None


@admin_bp.get("/schema")
@admin_required
def schema():
    # The admin page builds its forms from this description
    return jsonify(TABLES)


@admin_bp.get("/<table>")
@admin_required
def read_rows(table):
    problem = check_table(table)
    if problem:
        return problem
    # The table name is safe in the SQL text: it is one of the TABLES keys
    rows = get_db().execute(f"SELECT * FROM {table} ORDER BY id").fetchall()
    result = []
    for row in rows:
        item = dict(row)
        item.pop("password_hash", None)  # never send password hashes to the browser
        result.append(item)
    return jsonify(result)


@admin_bp.post("/<table>")
@admin_required
def create_row(table):
    problem = check_table(table)
    if problem:
        return problem
    values, problem = read_form(table, is_new=True)
    if problem:
        return problem

    # For example: INSERT INTO categories (name, description) VALUES (%s, %s) RETURNING id
    columns = ", ".join(values)
    marks = ", ".join(["%s"] * len(values))
    sql = f"INSERT INTO {table} ({columns}) VALUES ({marks}) RETURNING id"

    cursor, problem = save_rows(sql, list(values.values()))
    if problem:
        return problem
    return jsonify({"id": cursor.fetchone()["id"]}), 201


@admin_bp.put("/<table>/<int:row_id>")
@admin_required
def update_row(table, row_id):
    problem = check_table(table)
    if problem:
        return problem
    values, problem = read_form(table, is_new=False)
    if problem:
        return problem

    # For example: UPDATE categories SET name = %s, description = %s WHERE id = %s
    changes = ", ".join(f"{name} = %s" for name in values)
    sql = f"UPDATE {table} SET {changes} WHERE id = %s"

    cursor, problem = save_rows(sql, list(values.values()) + [row_id])
    if problem:
        return problem
    if cursor.rowcount == 0:
        return error("Row not found.", 404)
    return jsonify({"id": row_id})


@admin_bp.delete("/<table>/<int:row_id>")
@admin_required
def delete_row(table, row_id):
    problem = check_table(table)
    if problem:
        return problem
    if table == "users" and row_id == current_user()["id"]:
        return error("You cannot delete your own account.", 409)

    cursor, problem = save_rows(f"DELETE FROM {table} WHERE id = %s", [row_id])
    if problem:
        return problem
    if cursor.rowcount == 0:
        return error("Row not found.", 404)
    return jsonify({"deleted": row_id})
