-- Run order: 1 of 4 (1_tables -> 2_functions -> 3_security -> 4_seed); queries.sql and structure.sql can run any time after step 4
-- ======================================================================
-- Campus Events schema (PostgreSQL on Supabase)
-- Run in the pgAdmin Query Tool, or all four files at once with:
--     flask --app app init-db
--
-- ER model of the 5 tables
-- ----------------------------------------------------------------------
-- Entities:          categories, events, users, registrations, reviews
-- Keys:              every table has an identity primary key "id";
--                    natural unique keys: categories.name,
--                    users.username, users.email
-- 1:N relationships: categories -> events, users -> registrations,
--                    events -> registrations, users -> reviews,
--                    events -> reviews
-- M:N relationships: users -- events through registrations (who goes)
--                    and through reviews (who rated what).
--                    UNIQUE (user_id, event_id) keeps one row per pair.
-- Derived values (computed, NOT stored):
--                    free places = capacity - active registrations
--                    (function get_free_places in 2_functions.sql),
--                    event rating = AVG(reviews.rating)
-- Delete rules:      a category with events cannot be deleted (RESTRICT);
--                    deleting a user or event deletes its registrations
--                    and reviews (CASCADE)
-- ======================================================================

-- Start from a clean state (CASCADE also removes dependent foreign keys)
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS registrations CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE categories (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE users (
    id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    year_of_birth INTEGER NOT NULL CHECK (year_of_birth >= 1900),
    about         TEXT,
    photo         TEXT,                -- the picture itself, as a data URL
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TIMESTAMP(0) NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Almaty')
);

CREATE TABLE events (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- RESTRICT: a category that still has events cannot be deleted
    category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    title       TEXT NOT NULL,
    artist      TEXT,                -- used to search music in the iTunes API
    description TEXT NOT NULL,
    programme   TEXT,                -- one programme line per text line
    starts_at   TIMESTAMP(0) NOT NULL,           -- Almaty time
    duration    INTEGER NOT NULL CHECK (duration > 0),   -- minutes
    place       TEXT NOT NULL,
    address     TEXT,
    price       INTEGER CHECK (price >= 0),  -- tenge; 0 = free, NULL = not announced
    age_limit   INTEGER NOT NULL DEFAULT 0 CHECK (age_limit >= 0),
    capacity    INTEGER NOT NULL CHECK (capacity > 0),
    image       TEXT NOT NULL
);

CREATE TABLE registrations (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    comment    TEXT,
    status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
    created_at TIMESTAMP(0) NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Almaty'),
    -- one row per user and event; cancelling only changes the status
    UNIQUE (user_id, event_id)
);

CREATE TABLE reviews (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_id   INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text       TEXT NOT NULL,
    created_at TIMESTAMP(0) NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Almaty'),
    UNIQUE (user_id, event_id)
);

-- Indexes for the columns the site filters and joins on most
CREATE INDEX idx_events_starts_at ON events (starts_at);
CREATE INDEX idx_registrations_event ON registrations (event_id);
CREATE INDEX idx_reviews_event ON reviews (event_id);
