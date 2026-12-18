-- Campus Events database (SQLite)
-- 5 tables: categories, users, events, registrations, reviews
--
-- Relations:
--   categories 1 : N events
--   users      1 : N registrations,  events 1 : N registrations
--   users      1 : N reviews,        events 1 : N reviews
--   users and events are N : M through registrations
--
-- Free places are NOT stored: capacity minus active registrations
-- is counted in a query, so the number can never be out of date.

DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS registrations;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    year_of_birth INTEGER NOT NULL CHECK (year_of_birth >= 1900),
    about         TEXT,
    photo         TEXT,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    -- RESTRICT: a category that still has events cannot be deleted
    category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    title       TEXT NOT NULL,
    artist      TEXT,                -- used to search music in the iTunes API
    description TEXT NOT NULL,
    programme   TEXT,                -- one programme line per text line
    starts_at   TEXT NOT NULL,       -- 'YYYY-MM-DD HH:MM', Almaty time
    duration    INTEGER NOT NULL CHECK (duration > 0),   -- minutes
    place       TEXT NOT NULL,
    address     TEXT,
    price       INTEGER CHECK (price >= 0),  -- tenge; 0 = free, NULL = not announced
    age_limit   INTEGER NOT NULL DEFAULT 0 CHECK (age_limit >= 0),
    capacity    INTEGER NOT NULL CHECK (capacity > 0),
    image       TEXT NOT NULL
);

CREATE TABLE registrations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    comment    TEXT,
    status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    -- one row per user and event; cancelling only changes the status
    UNIQUE (user_id, event_id)
);

CREATE TABLE reviews (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text       TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    UNIQUE (user_id, event_id)
);

CREATE INDEX idx_events_starts_at ON events (starts_at);
CREATE INDEX idx_registrations_event ON registrations (event_id);
CREATE INDEX idx_reviews_event ON reviews (event_id);
