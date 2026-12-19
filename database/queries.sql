-- Campus Events: queries to run in pgAdmin (Query Tool) for the defence.
-- They only read data, except number 8, which ends with ROLLBACK.

-- 1. All events with their category, nearest first
SELECT e.id, e.title, c.name AS category, e.starts_at, e.place, e.price
FROM events e
JOIN categories c ON c.id = e.category_id
ORDER BY e.starts_at;

-- 2. Upcoming events and their free places (our function get_free_places)
SELECT e.title, e.starts_at, e.capacity, get_free_places(e.id) AS free_places
FROM events e
WHERE e.starts_at >= now() AT TIME ZONE 'Asia/Almaty'
ORDER BY e.starts_at;

-- 3. Who is registered for which event
SELECT u.username, e.title, r.status, r.created_at
FROM registrations r
JOIN users u ON u.id = r.user_id
JOIN events e ON e.id = r.event_id
ORDER BY e.title, u.username;

-- 4. Events nobody has registered for yet
SELECT e.title, e.starts_at
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id AND r.status = 'active'
WHERE r.id IS NULL;

-- 5. Average rating of every reviewed event, best first
SELECT e.title, ROUND(AVG(rev.rating), 1) AS rating, COUNT(*) AS reviews
FROM reviews rev
JOIN events e ON e.id = rev.event_id
GROUP BY e.id, e.title
ORDER BY rating DESC;

-- 6. Users with more than one active registration
SELECT u.username, COUNT(*) AS registrations
FROM users u
JOIN registrations r ON r.user_id = u.id
WHERE r.status = 'active'
GROUP BY u.id, u.username
HAVING COUNT(*) > 1
ORDER BY registrations DESC;

-- 7. Registrations per category with a total line (ROLLUP)
SELECT COALESCE(c.name, 'TOTAL') AS category, COUNT(r.id) AS registrations
FROM registrations r
JOIN events e ON e.id = r.event_id
JOIN categories c ON c.id = e.category_id
WHERE r.status = 'active'
GROUP BY ROLLUP (c.name)
ORDER BY c.name;

-- 8. A transaction: register dias (user 3) for JOJI (event 2), check, then undo
BEGIN;
SELECT get_free_places(2);
INSERT INTO registrations (user_id, event_id, comment) VALUES (3, 2, 'pgAdmin test');
SELECT get_free_places(2);
ROLLBACK;

SELECT get_free_places(2);
