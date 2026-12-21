# Campus Events

Event registration website for students in Almaty (Web Technologies course project, topic 2).
Users create an account, browse concerts and sports events, register for an event,
cancel a registration and review events they visited. An administrator manages all
data through the admin panel.

## Technologies

- **Frontend:** HTML, Bootstrap 5.3, JavaScript (fetch / AJAX), own CSS on the event page
- **Backend:** Python 3 + Flask
- **Database:** PostgreSQL on Supabase (5 tables, 1 SQL function)
- **Public APIs:** Open-Meteo (weather in Almaty), iTunes Search (songs of the artist)

## How to run

Copy `.env.example` to `.env`, fill in the values, then:

```
pip install -r requirements.txt
python app.py
```

Tests (they need a separate empty database): `python -m unittest`

### Demo accounts

| Role  | Email             | Password     |
|-------|-------------------|--------------|
| Admin | admin@campus.kz   | admin12345   |
| User  | aruzhan@campus.kz | student12345 |
| User  | dias@campus.kz    | student12345 |

## Pages

| Page                 | What it does                                                         |
|----------------------|----------------------------------------------------------------------|
| `index.html`         | Home page, design switcher "Campus Day / Concert Night", next event  |
| `events.html`        | Event list from the database: search, category and date filters      |
| `event-details.html` | Event page in own CSS (Flexbox, Grid, media queries), weather, music, reviews |
| `register.html`      | Registration for an event                                            |
| `confirmation.html`  | Registration result                                                  |
| `profile.html`       | Sign-up form with JS validation / profile and "My events"            |
| `login.html`         | Log in                                                               |
| `admin.html`         | Admin panel: CRUD for all 5 tables                                   |

## Project structure

```
app.py                  entry point: Vercel and "python app.py" start the site here
backend/
    app.py              routes of the site and the JSON API
    admin_api.py        admin panel API (one set of routes for all tables)
    database.py         connection to PostgreSQL, runs the SQL files
    helpers.py          error answers, current user, login/admin checks
frontend/               HTML pages, CSS, JavaScript, images
database/               all SQL
    1_tables.sql        5 tables, constraints, indexes
    2_functions.sql     function get_free_places
    3_security.sql      row level security for Supabase
    4_seed.sql          demo categories, events, users, registrations, reviews
    queries.sql         example queries for pgAdmin
tests/                  unit tests of the API
vercel.json             settings for the Vercel hosting
```

## Database

- `categories` (id, name, description)
- `users` (id, username, email, password_hash, year_of_birth, about, photo, role, created_at)
- `events` (id, category_id → categories, title, artist, description, programme, starts_at,
  duration, place, address, price, age_limit, capacity, image)
- `registrations` (id, user_id → users, event_id → events, comment, status, created_at)
- `reviews` (id, user_id → users, event_id → events, rating, text, created_at)

## API

| Method | URL                               | Description                       |
|--------|-----------------------------------|-----------------------------------|
| GET    | /api/categories                   | all categories                    |
| GET    | /api/events?search=&category=&when= | event list with filters         |
| GET    | /api/events/{id}                  | one event with reviews            |
| POST   | /api/events/{id}/registrations    | register for an event (login)     |
| POST   | /api/events/{id}/reviews          | add a review (visitors only)      |
| POST   | /api/auth/register                | create an account                 |
| POST   | /api/auth/login                   | log in                            |
| POST   | /api/auth/logout                  | log out                           |
| GET    | /api/auth/me                      | current user                      |
| GET    | /api/my/registrations             | my registrations                  |
| DELETE | /api/my/registrations/{id}        | cancel a registration             |
| GET    | /api/admin/schema                 | description of tables for forms   |
| GET/POST | /api/admin/{table}              | list / create rows (admin)        |
| PUT/DELETE | /api/admin/{table}/{id}       | edit / delete a row (admin)       |

Author: Talgat
