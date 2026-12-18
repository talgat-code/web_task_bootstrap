# Helpers used by both app.py and admin_api.py
from functools import wraps

from flask import jsonify, session

from database import get_db


def error(message, status=400, field=None):
    # Optional "field": the name of the input that has the problem,
    # so the page can show the text under that input
    data = {"error": message}
    if field:
        data["field"] = field
    return jsonify(data), status


def current_user():
    user_id = session.get("user_id")
    if user_id is None:
        return None
    sql = """
        SELECT *
        FROM users
        WHERE id = ?
    """
    return get_db().execute(sql, (user_id,)).fetchone()


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if current_user() is None:
            return error("Please log in first.", 401)
        return view(*args, **kwargs)
    return wrapper


def admin_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        user = current_user()
        if user is None:
            return error("Please log in first.", 401)
        if user["role"] != "admin":
            return error("Only an administrator can do this.", 403)
        return view(*args, **kwargs)
    return wrapper
