# API tests. Run from the project folder:  python -m unittest -v
# Every test creates all tables again with the demo data, so the tests need
# their own PostgreSQL database, set in TEST_DATABASE_URL (see README).
# Never point it to the real Supabase database: the tests delete everything.
import os
import sys
import unittest

from dotenv import load_dotenv

# Lets Python find app.py, which is one folder up from this file
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PROJECT_DIR)

load_dotenv(os.path.join(PROJECT_DIR, ".env"))
TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
if not TEST_DATABASE_URL:
    sys.exit("Set TEST_DATABASE_URL to an empty test database first (see README).")
if TEST_DATABASE_URL == os.environ.get("DATABASE_URL"):
    sys.exit("TEST_DATABASE_URL must not be the real database: the tests delete all data.")

# backend/app.py connects to DATABASE_URL, so the tests swap it before importing it
os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from backend.app import app  # noqa: E402
from backend.database import init_db  # noqa: E402


# A 1x1 PNG picture, written as a data URL (the way the browser sends it)
TINY_PNG = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8"
    "/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=="
)
ABOUT_30_WORDS = " ".join(["word"] * 30)

# Event ids from seed.sql
UPCOMING_EVENT = 1   # The Neighbourhood, July 2027
PAST_EVENT = 5       # Tyomny Prince, September 2026
DORA_EVENT = 6       # past, dias was not registered
MADK1D_EVENT = 7     # past, dias was registered
SMALL_EVENT = 4      # Volleyball Day, 40 places


def event_form(**changes):
    """All fields of the admin event form. Pass a field to change it."""
    form = {
        "title": "Volleyball Day",
        "category_id": 2,
        "description": "Games",
        "starts_at": "2027-03-06 10:00",
        "duration": 180,
        "place": "Court",
        "age_limit": 0,
        "capacity": 40,
        "image": "assets/images/volleyball-day.jpeg",
    }
    form.update(changes)
    return form


def new_user_form(**changes):
    """A correct sign-up form. Pass a field to change it."""
    form = {
        "username": "testuser",
        "email": "test@campus.kz",
        "password": "password123",
        "confirm_password": "password123",
        "year_of_birth": 2000,
        "about": ABOUT_30_WORDS,
        "photo": TINY_PNG,
    }
    form.update(changes)
    return form


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        with app.app_context():
            init_db()
        self.client = app.test_client()

    def login(self, email, password):
        return self.client.post("/api/auth/login", json={"email": email, "password": password})

    def login_as_admin(self):
        return self.login("admin@campus.kz", "admin12345")

    def login_as_dias(self):
        return self.login("dias@campus.kz", "student12345")


class EventTests(ApiTestCase):
    def test_list_events(self):
        response = self.client.get("/api/events")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json), 8)

    def test_search(self):
        events = self.client.get("/api/events?search=joji").json

        titles = [event["title"] for event in events]
        self.assertEqual(titles, ["JOJI"])

    def test_category_filter(self):
        events = self.client.get("/api/events?category=2").json

        for event in events:
            self.assertEqual(event["category"], "Sports")

    def test_upcoming_and_past(self):
        upcoming = self.client.get("/api/events?when=upcoming").json
        past = self.client.get("/api/events?when=past").json

        for event in upcoming:
            self.assertFalse(event["is_past"])
        for event in past:
            self.assertTrue(event["is_past"])
        self.assertEqual(len(upcoming) + len(past), 8)

    def test_all_events_upcoming_first(self):
        events = self.client.get("/api/events").json

        first_past = [event["is_past"] for event in events].index(True)
        for event in events[first_past:]:
            self.assertTrue(event["is_past"])

    def test_event_detail(self):
        event = self.client.get(f"/api/events/{PAST_EVENT}").json

        self.assertEqual(event["title"], "Tyomny Prince Concert")
        self.assertEqual(len(event["reviews"]), 2)
        self.assertEqual(event["rating"], 4.5)

    def test_unknown_event(self):
        response = self.client.get("/api/events/999")

        self.assertEqual(response.status_code, 404)


class AccountTests(ApiTestCase):
    def test_register_logs_in(self):
        response = self.client.post("/api/auth/register", json=new_user_form())

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["photo"], TINY_PNG)

        me = self.client.get("/api/auth/me").json
        self.assertTrue(me["logged_in"])

    def test_register_checks_fields_on_server(self):
        # (changed fields, the field that must get the error)
        cases = [
            ({"password": "short", "confirm_password": "short"}, "password"),
            ({"confirm_password": "different1"}, "confirm_password"),
            ({"year_of_birth": 2015}, "year_of_birth"),
            ({"about": "too short"}, "about"),
            ({"email": "not-an-email"}, "email"),
            ({"photo": "data:text/html;base64,PGI+"}, "photo"),
        ]
        for changes, field in cases:
            with self.subTest(field=field):
                form = new_user_form(**changes)
                response = self.client.post("/api/auth/register", json=form)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json["field"], field)

    def test_register_same_email_twice(self):
        form = new_user_form(email="aruzhan@campus.kz")
        response = self.client.post("/api/auth/register", json=form)

        self.assertEqual(response.status_code, 409)

    def test_login(self):
        response = self.login("aruzhan@campus.kz", "student12345")

        self.assertEqual(response.status_code, 200)

    def test_login_wrong_password(self):
        response = self.login("aruzhan@campus.kz", "wrong-password")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json["error"], "Wrong email or password.")

    def test_password_hash_is_not_sent(self):
        self.client.post("/api/auth/register", json=new_user_form())
        self.login_as_admin()

        users = self.client.get("/api/admin/users").json

        self.assertNotIn("password_hash", users[0])

    def test_form_post_without_json_is_refused(self):
        # data= sends a normal HTML form, not JSON
        response = self.client.post("/api/auth/login", data={"email": "a", "password": "b"})

        self.assertEqual(response.status_code, 415)


class RegistrationTests(ApiTestCase):
    def register(self, event_id, comment=""):
        url = f"/api/events/{event_id}/registrations"
        return self.client.post(url, json={"comment": comment})

    def test_needs_login(self):
        response = self.register(UPCOMING_EVENT)

        self.assertEqual(response.status_code, 401)

    def test_register_only_once(self):
        self.login_as_dias()

        first = self.register(UPCOMING_EVENT, "See you")
        second = self.register(UPCOMING_EVENT)

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 409)

    def test_cancel_and_register_again(self):
        self.login_as_dias()
        registration_id = self.register(UPCOMING_EVENT).json["id"]

        cancel = self.client.delete(f"/api/my/registrations/{registration_id}", json={})
        again = self.register(UPCOMING_EVENT)

        self.assertEqual(cancel.status_code, 200)
        self.assertEqual(again.status_code, 201)
        # The cancelled row is used again, not a new one
        self.assertEqual(again.json["id"], registration_id)

    def test_past_event_is_closed(self):
        self.login_as_dias()

        response = self.register(PAST_EVENT)

        self.assertEqual(response.status_code, 409)

    def test_no_places_left(self):
        # The admin makes the event 1 place big and takes that place
        self.login_as_admin()
        self.client.put(f"/api/admin/events/{SMALL_EVENT}", json=event_form(capacity=1))
        self.register(SMALL_EVENT)
        self.client.post("/api/auth/logout", json={})

        self.login_as_dias()
        response = self.register(SMALL_EVENT)

        self.assertEqual(response.status_code, 409)
        self.assertIn("no free places", response.json["error"])

    def test_cannot_cancel_other_users_registration(self):
        self.login_as_dias()

        # Registration 5 belongs to aruzhan (see database.py)
        response = self.client.delete("/api/my/registrations/5", json={})

        self.assertEqual(response.status_code, 404)


class ReviewTests(ApiTestCase):
    def review(self, event_id, rating, text):
        url = f"/api/events/{event_id}/reviews"
        return self.client.post(url, json={"rating": rating, "text": text})

    def setUp(self):
        super().setUp()
        self.login_as_dias()

    def test_visitor_can_review_once(self):
        first = self.review(MADK1D_EVENT, 5, "Great show!")
        second = self.review(MADK1D_EVENT, 4, "Again")

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 409)

    def test_no_review_before_the_event(self):
        response = self.review(UPCOMING_EVENT, 5, "Cannot wait")

        self.assertEqual(response.status_code, 409)

    def test_no_review_without_registration(self):
        response = self.review(DORA_EVENT, 5, "Nice one")

        self.assertEqual(response.status_code, 403)

    def test_rating_from_1_to_5(self):
        response = self.review(MADK1D_EVENT, 9, "Too good")

        self.assertEqual(response.status_code, 400)


class AdminTests(ApiTestCase):
    def test_guest_is_refused(self):
        response = self.client.get("/api/admin/events")

        self.assertEqual(response.status_code, 401)

    def test_normal_user_is_refused(self):
        self.login_as_dias()

        response = self.client.get("/api/admin/events")

        self.assertEqual(response.status_code, 403)

    def test_crud_on_every_table(self):
        self.login_as_admin()
        forms = {
            "categories": {"name": "Theatre", "description": "Plays"},
            "events": event_form(title="Chess Day"),
            "users": {
                "username": "newadmin",
                "email": "new@campus.kz",
                "password": "password123",
                "year_of_birth": 1999,
                "role": "admin",
            },
            "registrations": {"user_id": 3, "event_id": 2, "status": "active"},
            "reviews": {"user_id": 3, "event_id": 8, "rating": 3, "text": "OK"},
        }

        for table, form in forms.items():
            with self.subTest(table=table):
                # Create
                created = self.client.post(f"/api/admin/{table}", json=form)
                self.assertEqual(created.status_code, 201, created.json)
                row_id = created.json["id"]
                row_url = f"/api/admin/{table}/{row_id}"

                # Read
                rows = self.client.get(f"/api/admin/{table}").json
                ids = [row["id"] for row in rows]
                self.assertIn(row_id, ids)

                # Update
                updated = self.client.put(row_url, json=form)
                self.assertEqual(updated.status_code, 200)

                # Delete
                deleted = self.client.delete(row_url, json={})
                self.assertEqual(deleted.status_code, 200)

    def test_category_with_events_cannot_be_deleted(self):
        self.login_as_admin()

        response = self.client.delete("/api/admin/categories/1", json={})

        self.assertEqual(response.status_code, 409)

    def test_database_checks_the_rating(self):
        self.login_as_admin()
        form = {"user_id": 3, "event_id": 8, "rating": 7, "text": "x"}

        response = self.client.post("/api/admin/reviews", json=form)

        self.assertEqual(response.status_code, 409)

    def test_wrong_date_format(self):
        self.login_as_admin()

        response = self.client.post("/api/admin/events", json=event_form(starts_at="tomorrow"))

        self.assertEqual(response.status_code, 400)

    def test_admin_cannot_delete_own_account(self):
        self.login_as_admin()

        response = self.client.delete("/api/admin/users/1", json={})

        self.assertEqual(response.status_code, 409)

    def test_unknown_table(self):
        self.login_as_admin()

        response = self.client.get("/api/admin/passwords")

        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
