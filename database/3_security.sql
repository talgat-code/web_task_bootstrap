-- Step 3 of 4: security.
-- Supabase also opens the tables to the internet through its own REST API.
-- Row level security with no rules closes that door: only our Flask server,
-- which connects as the owner of the tables, can read and change the data.
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
