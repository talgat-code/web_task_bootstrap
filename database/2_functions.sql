-- Free places for one event: capacity minus active registrations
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
