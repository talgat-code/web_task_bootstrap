-- Run order: 2 of 4 (1_tables -> 2_functions -> 3_security -> 4_seed); queries.sql and structure.sql can run any time after step 4
-- ======================================================================
-- Stored functions. Run after 1_tables.sql. Safe to re-run:
-- CREATE OR REPLACE replaces a function with the same name.
-- ======================================================================


-- ----------------------------------------------------------------------
-- get_free_places
-- Purpose:    how many places are still free for one event.
--             Cancelled registrations do not take a place.
-- Parameters: p_event_id - id of the event
-- Returns:    INTEGER (capacity - active registrations);
--             NULL if there is no event with this id
-- Used by:    backend/app.py (event list, event page, registration)
-- Example:    SELECT get_free_places(2);
-- ----------------------------------------------------------------------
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
