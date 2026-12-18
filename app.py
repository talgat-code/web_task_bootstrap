# Campus Events: Flask server.
# Flask gives the browser the HTML pages from the "static" folder.
# The JavaScript on those pages then asks the /api/... addresses below
# for data and gets JSON back (AJAX), so pages never reload to show new data.
import base64
import os
import re
import sqlite3
import uuid
from datetime import datetime

from flask import Flask, current_app, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

from database import BASE_DIR, close_db, get_db, init_db
from admin_api import admin_bp
from helpers import current_user, error, login_required

# On Vercel the project folder is read-only: only /tmp can be written.
# /tmp is cleared from time to time, so there the demo data comes back.
if os.environ.get("VERCEL"):
    DATA_DIR = "/tmp"
else:
    DATA_DIR = BASE_DIR

app = Flask(__name__, static_folder="static", static_url_path="")
app.config["DATABASE"] = os.path.join(DATA_DIR, "campus_events.db")
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-only-change-me")
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["UPLOAD_DIR"] = os.path.join(DATA_DIR, "uploads")
app.json.sort_keys = False   # keep the column order of admin_api.TABLES in JSON
app.teardown_appcontext(close_db)

MAX_PHOTO_SIZE = 1024 * 1024  # 1 MB
PHOTO_TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


# ---------- small helpers ----------

def now_text():
    # Same format as events.starts_at, so the two can be compared as text
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def count_words(text):
    return len(text.split())


@app.before_request
def require_json_for_changes():
    # Pages from another site cannot send JSON with a cookie without
    # permission (CORS), so this together with SameSite protects from CSRF
    if request.path.startswith("/api/") and request.method in ("POST", "PUT", "DELETE"):
        if not request.is_json:
            return error("The request must be JSON.", 415)


@app.errorhandler(404)
def not_found(e):
    if request.path.startswith("/api/"):
        return error("Not found.", 404)
    return e


# ---------- pages ----------

@app.route("/")
def home():
    return send_from_directory(app.static_folder, "index.html")


# ---------- events ----------

# Every event comes with its category name, free places and average rating.
# Free places are counted, not stored: capacity minus active registrations.
EVENT_SELECT = """
    SELECT
        e.*,
        c.name AS category,
        e.capacity - (
            SELECT COUNT(*)
            FROM registrations r
            WHERE r.event_id = e.id
              AND r.status = 'active'
        ) AS seats_left,
        (
            SELECT ROUND(AVG(rev.rating), 1)
            FROM reviews rev
            WHERE rev.event_id = e.id
        ) AS rating
    FROM events e
    JOIN categories c ON c.id = e.category_id
"""


def event_to_dict(row):
    event = dict(row)
    event["is_past"] = event["starts_at"] < now_text()
    return event


def find_event(event_id):
    sql = EVENT_SELECT + "WHERE e.id = ?"
    return get_db().execute(sql, (event_id,)).fetchone()


@app.get("/api/categories")
def list_categories():
    sql = """
        SELECT *
        FROM categories
        ORDER BY name
    """
    rows = get_db().execute(sql).fetchall()
    return jsonify([dict(row) for row in rows])


@app.get("/api/events")
def list_events():
    # Filters from the URL: ?search=joji&category=1&when=upcoming
    conditions = []
    params = []

    search = request.args.get("search", "").strip()
    if search:
        conditions.append("(e.title LIKE ? OR e.artist LIKE ? OR e.place LIKE ?)")
        pattern = f"%{search}%"
        params += [pattern, pattern, pattern]

    category = request.args.get("category", "")
    if category.isdigit():
        conditions.append("e.category_id = ?")
        params.append(int(category))

    now = now_text()
    when = request.args.get("when", "all")
    if when == "upcoming":
        conditions.append("e.starts_at >= ?")
        params.append(now)
        order = "ORDER BY e.starts_at"
    elif when == "past":
        conditions.append("e.starts_at < ?")
        params.append(now)
        order = "ORDER BY e.starts_at DESC"
    else:
        # Upcoming events first (the nearest on top), then past ones (the latest on top).
        # "e.starts_at < ?" is 0 for upcoming and 1 for past events.
        order = """
            ORDER BY
                e.starts_at < ?,
                CASE WHEN e.starts_at >= ? THEN e.starts_at END,
                e.starts_at DESC
        """
        params += [now, now]

    # Example: SELECT ... WHERE e.category_id = ? AND e.starts_at >= ? ORDER BY e.starts_at
    sql = EVENT_SELECT
    if conditions:
        sql += "WHERE " + " AND ".join(conditions) + "\n"
    sql += order

    rows = get_db().execute(sql, params).fetchall()
    return jsonify([event_to_dict(row) for row in rows])


@app.get("/api/events/<int:event_id>")
def event_detail(event_id):
    row = find_event(event_id)
    if row is None:
        return error("Event not found.", 404)

    event = event_to_dict(row)
    reviews = get_db().execute(
        """
        SELECT rev.rating, rev.text, rev.created_at, u.username
        FROM reviews rev
        JOIN users u ON u.id = rev.user_id
        WHERE rev.event_id = ?
        ORDER BY rev.created_at DESC
        """,
        (event_id,),
    ).fetchall()
    event["reviews"] = [dict(review) for review in reviews]

    # What the logged-in user may do on this page
    event["my_status"] = None
    event["my_review"] = False
    user = current_user()
    if user is not None:
        registration = get_db().execute(
            """
            SELECT status
            FROM registrations
            WHERE user_id = ?
              AND event_id = ?
            """,
            (user["id"], event_id),
        ).fetchone()
        if registration is not None:
            event["my_status"] = registration["status"]
        for review in reviews:
            if review["username"] == user["username"]:
                event["my_review"] = True
    return jsonify(event)


@app.post("/api/events/<int:event_id>/registrations")
@login_required
def register_for_event(event_id):
    user = current_user()
    comment = str(request.json.get("comment", "")).strip()
    if len(comment) > 500:
        return error("The comment must be shorter than 500 characters.", field="comment")

    db = get_db()
    # IMMEDIATE locks the database for writing until COMMIT, so two people
    # cannot take the last free place at the same moment
    db.execute("BEGIN IMMEDIATE")
    try:
        event = find_event(event_id)
        if event is None:
            db.execute("ROLLBACK")
            return error("Event not found.", 404)
        if event["starts_at"] < now_text():
            db.execute("ROLLBACK")
            return error("This event has already taken place.", 409)

        old = db.execute(
            """
            SELECT id, status
            FROM registrations
            WHERE user_id = ?
              AND event_id = ?
            """,
            (user["id"], event_id),
        ).fetchone()
        if old is not None and old["status"] == "active":
            db.execute("ROLLBACK")
            return error("You are already registered for this event.", 409)
        if event["seats_left"] <= 0:
            db.execute("ROLLBACK")
            return error("Sorry, there are no free places left.", 409)

        if old is None:
            cursor = db.execute(
                """
                INSERT INTO registrations (user_id, event_id, comment)
                VALUES (?, ?, ?)
                """,
                (user["id"], event_id, comment),
            )
            registration_id = cursor.lastrowid
        else:
            # The user cancelled before: use the same row again
            db.execute(
                """
                UPDATE registrations
                SET status = 'active',
                    comment = ?,
                    created_at = datetime('now', 'localtime')
                WHERE id = ?
                """,
                (comment, old["id"]),
            )
            registration_id = old["id"]
        db.execute("COMMIT")
    except sqlite3.Error:
        db.execute("ROLLBACK")
        raise

    return jsonify({"id": registration_id, "event": event["title"]}), 201


@app.post("/api/events/<int:event_id>/reviews")
@login_required
def add_review(event_id):
    user = current_user()
    event = find_event(event_id)
    if event is None:
        return error("Event not found.", 404)

    try:
        rating = int(request.json.get("rating"))
    except (TypeError, ValueError):
        rating = 0
    text = str(request.json.get("text", "")).strip()
    if rating < 1 or rating > 5:
        return error("Choose a rating from 1 to 5.", field="rating")
    if len(text) < 5:
        return error("Write at least a few words.", field="text")

    if event["starts_at"] >= now_text():
        return error("You can review an event only after it has taken place.", 409)
    visited = get_db().execute(
        """
        SELECT 1
        FROM registrations
        WHERE user_id = ?
          AND event_id = ?
          AND status = 'active'
        """,
        (user["id"], event_id),
    ).fetchone()
    if visited is None:
        return error("Only people who were registered can review this event.", 403)

    try:
        get_db().execute(
            """
            INSERT INTO reviews (user_id, event_id, rating, text)
            VALUES (?, ?, ?, ?)
            """,
            (user["id"], event_id, rating, text),
        )
    except sqlite3.IntegrityError:  # UNIQUE (user_id, event_id)
        return error("You have already reviewed this event.", 409)
    return jsonify({"rating": rating}), 201


# ---------- accounts ----------

def check_new_user(data):
    # Same rules as profile.js. Returns an error response or None.
    current_year = datetime.now().year
    if len(data["username"]) < 2:
        return error("Username must be at least 2 characters.", field="username")
    if not EMAIL_PATTERN.match(data["email"]):
        return error("Please enter a valid email address.", field="email")
    if len(data["password"]) < 8:
        return error("Password must be at least 8 characters.", field="password")
    if data["password"] != data["confirm_password"]:
        return error("Passwords do not match.", field="confirm_password")
    year = data["year_of_birth"]
    if year is None or year < 1900 or year > current_year:
        message = f"Year of birth must be between 1900 and {current_year}."
        return error(message, field="year_of_birth")
    if current_year - year <= 18:
        return error("You must be over 18 years old.", field="year_of_birth")
    if count_words(data["about"]) < 30:
        return error("Information must be at least 30 words long.", field="about")
    return None


def save_photo(data_url):
    # The browser sends the photo as "data:image/png;base64,....".
    # Returns (path for the <img>, None) or (None, error message).
    match = re.match(r"^data:(image/[a-z]+);base64,(.+)$", data_url or "", re.DOTALL)
    if match is None or match.group(1) not in PHOTO_TYPES:
        return None, "Please choose a PNG, JPG or WEBP image."
    try:
        content = base64.b64decode(match.group(2), validate=True)
    except ValueError:
        return None, "The photo could not be read."
    if len(content) > MAX_PHOTO_SIZE:
        return None, "The photo must be smaller than 1 MB."

    # A random file name: the user's own file name is never trusted
    extension = PHOTO_TYPES[match.group(1)]
    name = f"{uuid.uuid4().hex}.{extension}"

    folder = current_app.config["UPLOAD_DIR"]
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, name), "wb") as file:
        file.write(content)
    return f"uploads/{name}", None


def user_to_dict(user):
    # Everything about the user except the password hash
    return {
        "id": user["id"],
        "username": user["username"],
        "email": user["email"],
        "year_of_birth": user["year_of_birth"],
        "about": user["about"],
        "photo": user["photo"],
        "role": user["role"],
    }


@app.post("/api/auth/register")
def register_user():
    body = request.json
    try:
        year = int(body.get("year_of_birth"))
    except (TypeError, ValueError):
        year = None
    data = {
        "username": str(body.get("username", "")).strip(),
        "email": str(body.get("email", "")).strip().lower(),
        "password": str(body.get("password", "")),
        "confirm_password": str(body.get("confirm_password", "")),
        "year_of_birth": year,
        "about": str(body.get("about", "")).strip(),
    }
    problem = check_new_user(data)
    if problem:
        return problem

    taken = get_db().execute(
        """
        SELECT username, email
        FROM users
        WHERE username = ?
           OR email = ?
        """,
        (data["username"], data["email"]),
    ).fetchone()
    if taken is not None and taken["email"] == data["email"]:
        return error("An account with this email already exists.", 409, field="email")
    if taken is not None:
        return error("This username is already taken.", 409, field="username")

    photo, photo_error = save_photo(body.get("photo"))
    if photo_error:
        return error(photo_error, field="photo")

    cursor = get_db().execute(
        """
        INSERT INTO users (username, email, password_hash, year_of_birth, about, photo)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            data["username"],
            data["email"],
            generate_password_hash(data["password"]),
            data["year_of_birth"],
            data["about"],
            photo,
        ),
    )
    session.clear()
    session["user_id"] = cursor.lastrowid
    return jsonify(user_to_dict(current_user())), 201


@app.post("/api/auth/login")
def login():
    email = str(request.json.get("email", "")).strip().lower()
    password = str(request.json.get("password", ""))
    user = get_db().execute(
        """
        SELECT *
        FROM users
        WHERE email = ?
        """,
        (email,),
    ).fetchone()

    # The answer does not say whether the email or the password was wrong:
    # otherwise anyone could check which emails are registered on the site
    if user is None or not check_password_hash(user["password_hash"], password):
        return error("Wrong email or password.", 401)

    session.clear()
    session["user_id"] = user["id"]
    return jsonify(user_to_dict(user))


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify({"logged_in": False})


@app.get("/api/auth/me")
def me():
    user = current_user()
    if user is None:
        return jsonify({"logged_in": False})
    data = user_to_dict(user)
    data["logged_in"] = True
    return jsonify(data)


@app.get("/api/my/registrations")
@login_required
def my_registrations():
    rows = get_db().execute(
        """
        SELECT
            r.id,
            r.status,
            r.comment,
            r.created_at,
            e.id AS event_id,
            e.title,
            e.starts_at,
            e.place,
            e.image
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        WHERE r.user_id = ?
        ORDER BY e.starts_at
        """,
        (current_user()["id"],),
    ).fetchall()
    result = []
    for row in rows:
        registration = dict(row)
        registration["is_past"] = row["starts_at"] < now_text()
        result.append(registration)
    return jsonify(result)


@app.delete("/api/my/registrations/<int:registration_id>")
@login_required
def cancel_registration(registration_id):
    # "AND user_id = ?" means nobody can cancel another person's registration
    row = get_db().execute(
        """
        SELECT r.id, e.starts_at
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        WHERE r.id = ?
          AND r.user_id = ?
          AND r.status = 'active'
        """,
        (registration_id, current_user()["id"]),
    ).fetchone()
    if row is None:
        return error("Registration not found.", 404)
    if row["starts_at"] < now_text():
        return error("A past event cannot be cancelled.", 409)

    get_db().execute(
        """
        UPDATE registrations
        SET status = 'cancelled'
        WHERE id = ?
        """,
        (registration_id,),
    )
    return jsonify({"status": "cancelled"})


@app.get("/uploads/<name>")
def uploaded_photo(name):
    return send_from_directory(current_app.config["UPLOAD_DIR"], name)


app.register_blueprint(admin_bp)


def create_db_if_missing():
    if not os.path.exists(app.config["DATABASE"]):
        with app.app_context():
            init_db()


# Runs on every start of the server: "python app.py" and on Vercel
create_db_if_missing()


@app.cli.command("init-db")
def init_db_command():
    """Create the tables again and add the demo data."""
    init_db()
    print(f"Database created: {app.config['DATABASE']}")


if __name__ == "__main__":
    app.run(debug=True)
