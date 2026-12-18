# API tests. Run from the project folder:  python -m unittest -v
# Every test gets a fresh copy of the demo database in a temporary folder.
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app  # noqa: E402
from database import init_db  # noqa: E402

# A 1x1 PNG picture, written as a data URL (like the browser sends it)
TINY_PNG = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8"
            "/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==")
ABOUT = " ".join(["word"] * 30)

UPCOMING_EVENT = 1   # The Neighbourhood, July 2027
PAST_EVENT = 5       # Tyomny Prince, September 2026
SMALL_EVENT = 4      # Volleyball Day, 40 places


def event_form(**changes):
    # All fields of the admin event form, with some of them changed
    form = {"title": "Volleyball Day", "category_id": 2, "description": "Games",
            "starts_at": "2027-03-06 10:00", "duration": 180, "place": "Court",
            "age_limit": 0, "capacity": 40, "image": "assets/images/volleyball-day.jpeg"}
    form.update(changes)
    return form


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        app.config["DATABASE"] = os.path.join(self.folder.name, "test.db")
        app.config["UPLOAD_DIR"] = self.folder.name
        app.config["TESTING"] = True
        with app.app_context():
            init_db()
        self.client = app.test_client()

    def tearDown(self):
        self.folder.cleanup()

    def login(self, email, password):
        return self.client.post("/api/auth/login", json={"email": email, "password": password})

    def new_user_data(self, **changes):
        data = {"username": "testuser", "email": "test@campus.kz", "password": "password123",
                "confirm_password": "password123", "year_of_birth": 2000,
                "about": ABOUT, "photo": TINY_PNG}
        data.update(changes)
        return data


class EventTests(ApiTestCase):
    def test_list_events(self):
        response = self.client.get("/api/events")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json), 8)

    def test_search_and_category_filter(self):
        found = self.client.get("/api/events?search=joji").json
        self.assertEqual([event["title"] for event in found], ["JOJI"])
        sports = self.client.get("/api/events?category=2").json
        self.assertTrue(all(event["category"] == "Sports" for event in sports))

    def test_upcoming_and_past(self):
        upcoming = self.client.get("/api/events?when=upcoming").json
        past = self.client.get("/api/events?when=past").json
        self.assertTrue(all(not event["is_past"] for event in upcoming))
        self.assertTrue(all(event["is_past"] for event in past))
        self.assertEqual(len(upcoming) + len(past), 8)

    def test_event_detail_and_404(self):
        event = self.client.get("/api/events/" + str(PAST_EVENT)).json
        self.assertEqual(event["title"], "Tyomny Prince Concert")
        self.assertEqual(len(event["reviews"]), 2)
        self.assertEqual(event["rating"], 4.5)
        self.assertEqual(self.client.get("/api/events/999").status_code, 404)


class AccountTests(ApiTestCase):
    def test_register_logs_in(self):
        response = self.client.post("/api/auth/register", json=self.new_user_data())
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.json["photo"].startswith("uploads/"))
        self.assertTrue(self.client.get("/api/auth/me").json["logged_in"])

    def test_register_checks_fields_on_server(self):
        cases = [
            ({"password": "short", "confirm_password": "short"}, "password"),
            ({"confirm_password": "different1"}, "confirm_password"),
            ({"year_of_birth": 2015}, "year_of_birth"),
            ({"about": "too short"}, "about"),
            ({"email": "not-an-email"}, "email"),
            ({"photo": "data:text/html;base64,PGI+"}, "photo"),
        ]
        for changes, field in cases:
            response = self.client.post("/api/auth/register", json=self.new_user_data(**changes))
            self.assertEqual(response.status_code, 400, field)
            self.assertEqual(response.json["field"], field)

    def test_register_same_email_twice(self):
        response = self.client.post("/api/auth/register",
                                    json=self.new_user_data(email="aruzhan@campus.kz"))
        self.assertEqual(response.status_code, 409)

    def test_login_and_wrong_password(self):
        self.assertEqual(self.login("aruzhan@campus.kz", "student12345").status_code, 200)
        wrong = self.login("aruzhan@campus.kz", "wrong-password")
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(wrong.json["error"], "Wrong email or password.")

    def test_password_is_hashed(self):
        self.client.post("/api/auth/register", json=self.new_user_data())
        self.login("admin@campus.kz", "admin12345")
        users = self.client.get("/api/admin/users").json
        self.assertNotIn("password_hash", users[0])

    def test_form_post_without_json_is_refused(self):
        response = self.client.post("/api/auth/login", data={"email": "a", "password": "b"})
        self.assertEqual(response.status_code, 415)


class RegistrationTests(ApiTestCase):
    def test_needs_login(self):
        response = self.client.post("/api/events/1/registrations", json={})
        self.assertEqual(response.status_code, 401)

    def test_register_cancel_and_register_again(self):
        self.login("dias@campus.kz", "student12345")
        first = self.client.post("/api/events/1/registrations", json={"comment": "See you"})
        self.assertEqual(first.status_code, 201)
        twice = self.client.post("/api/events/1/registrations", json={})
        self.assertEqual(twice.status_code, 409)

        registration_id = first.json["id"]
        cancel = self.client.delete("/api/my/registrations/" + str(registration_id), json={})
        self.assertEqual(cancel.status_code, 200)
        again = self.client.post("/api/events/1/registrations", json={})
        self.assertEqual(again.status_code, 201)
        self.assertEqual(again.json["id"], registration_id)  # the same row is used again

    def test_past_event_is_closed(self):
        self.login("dias@campus.kz", "student12345")
        response = self.client.post("/api/events/" + str(PAST_EVENT) + "/registrations", json={})
        self.assertEqual(response.status_code, 409)

    def test_no_places_left(self):
        self.login("admin@campus.kz", "admin12345")
        self.client.put("/api/admin/events/" + str(SMALL_EVENT), json=event_form(capacity=1))
        self.client.post("/api/events/" + str(SMALL_EVENT) + "/registrations", json={})
        self.client.post("/api/auth/logout", json={})

        self.login("dias@campus.kz", "student12345")
        response = self.client.post("/api/events/" + str(SMALL_EVENT) + "/registrations", json={})
        self.assertEqual(response.status_code, 409)
        self.assertIn("no free places", response.json["error"])

    def test_cannot_cancel_other_users_registration(self):
        self.login("dias@campus.kz", "student12345")
        # registration 5 belongs to aruzhan (see database.py)
        response = self.client.delete("/api/my/registrations/5", json={})
        self.assertEqual(response.status_code, 404)


class ReviewTests(ApiTestCase):
    def test_visitor_can_review_once(self):
        # dias is registered for the past Madk1d concert (event 7)
        self.login("dias@campus.kz", "student12345")
        first = self.client.post("/api/events/7/reviews", json={"rating": 5, "text": "Great show!"})
        self.assertEqual(first.status_code, 201)
        second = self.client.post("/api/events/7/reviews", json={"rating": 4, "text": "Again"})
        self.assertEqual(second.status_code, 409)

    def test_review_rules(self):
        self.login("dias@campus.kz", "student12345")
        future = self.client.post("/api/events/1/reviews", json={"rating": 5, "text": "Cannot wait"})
        self.assertEqual(future.status_code, 409)
        not_visited = self.client.post("/api/events/6/reviews", json={"rating": 5, "text": "Nice one"})
        self.assertEqual(not_visited.status_code, 403)
        bad_rating = self.client.post("/api/events/7/reviews", json={"rating": 9, "text": "Too good"})
        self.assertEqual(bad_rating.status_code, 400)


class AdminTests(ApiTestCase):
    def test_only_admin(self):
        self.assertEqual(self.client.get("/api/admin/events").status_code, 401)
        self.login("dias@campus.kz", "student12345")
        self.assertEqual(self.client.get("/api/admin/events").status_code, 403)

    def test_crud_on_every_table(self):
        self.login("admin@campus.kz", "admin12345")
        forms = {
            "categories": {"name": "Theatre", "description": "Plays"},
            "events": event_form(title="Chess Day"),
            "users": {"username": "newadmin", "email": "new@campus.kz", "password": "password123",
                      "year_of_birth": 1999, "role": "admin"},
            "registrations": {"user_id": 3, "event_id": 2, "status": "active"},
            "reviews": {"user_id": 3, "event_id": 8, "rating": 3, "text": "OK"},
        }
        for table, form in forms.items():
            created = self.client.post("/api/admin/" + table, json=form)
            self.assertEqual(created.status_code, 201, table + ": " + str(created.json))
            row_url = "/api/admin/" + table + "/" + str(created.json["id"])
            self.assertEqual(self.client.put(row_url, json=form).status_code, 200, table)
            ids = [row["id"] for row in self.client.get("/api/admin/" + table).json]
            self.assertIn(created.json["id"], ids)
            self.assertEqual(self.client.delete(row_url, json={}).status_code, 200, table)

    def test_database_rules_give_clear_errors(self):
        self.login("admin@campus.kz", "admin12345")
        used_category = self.client.delete("/api/admin/categories/1", json={})
        self.assertEqual(used_category.status_code, 409)
        bad_rating = self.client.post("/api/admin/reviews",
                                      json={"user_id": 3, "event_id": 8, "rating": 7, "text": "x"})
        self.assertEqual(bad_rating.status_code, 409)
        bad_date = self.client.post("/api/admin/events",
                                    json=event_form(starts_at="tomorrow"))
        self.assertEqual(bad_date.status_code, 400)
        self.assertEqual(self.client.delete("/api/admin/users/1", json={}).status_code, 409)
        self.assertEqual(self.client.get("/api/admin/passwords").status_code, 404)


if __name__ == "__main__":
    unittest.main()
