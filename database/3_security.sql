-- Run order: 3 of 4 (1_tables -> 2_functions -> 3_security -> 4_seed); queries.sql and structure.sql can run any time after step 4
-- ======================================================================
-- Security: Row Level Security (RLS) on every table. Safe to re-run.
-- ======================================================================

-- RLS with no policies (rules) closes the tables to Supabase's public REST API.
-- Our server connects as the owner of the tables, so it is not affected.
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
