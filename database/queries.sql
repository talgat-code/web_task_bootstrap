-- Run order: any time after step 4 (1_tables -> 2_functions -> 3_security -> 4_seed)
-- ======================================================================
-- Demonstration queries for the Campus Events database
-- Run in the pgAdmin Query Tool, one query at a time (select it, F5).
-- Sections: J = joins, A = aggregates, S = subqueries, T = transaction
-- Only T1 changes data, and it ends with ROLLBACK.
-- ======================================================================


-- ----------------------------------------------------------------------
-- JOINS
-- ----------------------------------------------------------------------

-- J1. All events with their category, nearest first (INNER JOIN).
--     Every event has a category, so no event is lost.
SELECT e.id,
       e.title,
       c.name AS category,
       e.starts_at,
       e.place,
       e.price
FROM events e
INNER JOIN categories c ON c.id = e.category_id
ORDER BY e.starts_at;

-- J2. Who is registered for which event (3 tables).
SELECT u.username,
       e.title,
       r.status,
       r.created_at
FROM registrations r
INNER JOIN users u  ON u.id = r.user_id
INNER JOIN events e ON e.id = r.event_id
ORDER BY e.title, u.username;

-- J3. Events nobody has registered for yet (LEFT JOIN + IS NULL).
--     LEFT JOIN keeps an event without registrations; its r.* columns
--     are NULL, and WHERE keeps only those rows.
SELECT e.title,
       e.starts_at
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
                         AND r.status = 'active'
WHERE r.id IS NULL
ORDER BY e.starts_at;


-- ----------------------------------------------------------------------
-- AGGREGATES
-- ----------------------------------------------------------------------

-- A1. Upcoming events and their free places (our function get_free_places).
SELECT e.title,
       e.starts_at,
       e.capacity,
       get_free_places(e.id) AS free_places
FROM events e
WHERE e.starts_at >= now() AT TIME ZONE 'Asia/Almaty'
ORDER BY e.starts_at;

-- A2. Average rating of every reviewed event, best first (AVG, GROUP BY).
SELECT e.title,
       ROUND(AVG(rev.rating), 1) AS rating,
       COUNT(*)                  AS reviews
FROM reviews rev
INNER JOIN events e ON e.id = rev.event_id
GROUP BY e.id, e.title
ORDER BY rating DESC;

-- A3. Users with more than one active registration (HAVING).
--     WHERE filters rows before grouping, HAVING filters the groups.
SELECT u.username,
       COUNT(*) AS registrations
FROM users u
INNER JOIN registrations r ON r.user_id = u.id
WHERE r.status = 'active'
GROUP BY u.id, u.username
HAVING COUNT(*) > 1
ORDER BY registrations DESC;

-- A4. Active registrations per category with a TOTAL line (ROLLUP).
--     ROLLUP adds one extra row where c.name is NULL: the sum of all.
SELECT COALESCE(c.name, 'TOTAL') AS category,
       COUNT(r.id)               AS registrations
FROM registrations r
INNER JOIN events e     ON e.id = r.event_id
INNER JOIN categories c ON c.id = e.category_id
WHERE r.status = 'active'
GROUP BY ROLLUP (c.name)
ORDER BY c.name;


-- ----------------------------------------------------------------------
-- SUBQUERIES
-- ----------------------------------------------------------------------

-- S1. Events rated above the average of all reviews (scalar subquery:
--     the inner SELECT returns one number).
SELECT e.title,
       ROUND(AVG(rev.rating), 1) AS rating
FROM events e
INNER JOIN reviews rev ON rev.event_id = e.id
GROUP BY e.id, e.title
HAVING AVG(rev.rating) > (SELECT AVG(rating) FROM reviews);

-- S2. Users who have never registered for anything (NOT EXISTS with a
--     correlated subquery: it runs once for every user u).
SELECT u.username,
       u.email
FROM users u
WHERE NOT EXISTS (SELECT 1
                  FROM registrations r
                  WHERE r.user_id = u.id);


-- ----------------------------------------------------------------------
-- TRANSACTION
-- ----------------------------------------------------------------------

-- T1. Register dias (user 3) for JOJI (event 2), check, then undo.
--     Free places go 300 -> 299 inside the transaction and back to 300
--     after ROLLBACK. The site does the same with COMMIT.
BEGIN;
SELECT get_free_places(2);
INSERT INTO registrations (user_id, event_id, comment)
VALUES (3, 2, 'pgAdmin test');
SELECT get_free_places(2);
ROLLBACK;

SELECT get_free_places(2);
