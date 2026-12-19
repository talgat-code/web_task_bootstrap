-- Campus Events database (PostgreSQL on Supabase)
-- 5 tables: categories, users, events, registrations, reviews
--
-- Relations:
--   categories 1 : N events
--   users      1 : N registrations,  events 1 : N registrations
--   users      1 : N reviews,        events 1 : N reviews
--   users and events are N : M through registrations
--
-- Free places are NOT stored: the function get_free_places() counts
-- capacity minus active registrations, so the number is never out of date.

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

CREATE INDEX idx_events_starts_at ON events (starts_at);
CREATE INDEX idx_registrations_event ON registrations (event_id);
CREATE INDEX idx_reviews_event ON reviews (event_id);

-- Free places of one event: capacity minus active registrations
CREATE OR REPLACE FUNCTION get_free_places(p_event_id INTEGER)
RETURNS INTEGER
LANGUAGE sql
AS $$
    SELECT e.capacity - COUNT(r.id)::INTEGER
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id AND r.status = 'active'
    WHERE e.id = p_event_id
    GROUP BY e.capacity;
$$;

-- Supabase also opens the tables to the internet through its own REST API.
-- Row level security with no rules closes that door: only our Flask server,
-- which connects as the owner of the tables, can read and change the data.
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
