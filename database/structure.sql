-- Run order: any time after step 4 (1_tables -> 2_functions -> 3_security -> 4_seed)
-- ======================================================================
-- Database structure report (read-only): columns, keys and checks of
-- our 5 tables, taken from PostgreSQL's own catalog information_schema.
-- ======================================================================

-- (a) Columns: type, NULL allowed or not, default value
SELECT table_name,
       column_name,
       data_type,
       is_nullable,
       column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('categories', 'events', 'users', 'registrations', 'reviews')
ORDER BY table_name, ordinal_position;

-- (b) Constraints: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK.
--     PostgreSQL also lists NOT NULL as CHECKs; they are hidden here
--     because (a) already shows them.
SELECT tc.table_name,
       tc.constraint_type,
       tc.constraint_name,
       string_agg(DISTINCT kcu.column_name, ', ') AS columns,
       ccu.table_name                             AS references_table,
       cc.check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
       ON kcu.constraint_name = tc.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu
       ON ccu.constraint_name = tc.constraint_name
      AND tc.constraint_type = 'FOREIGN KEY'
LEFT JOIN information_schema.check_constraints cc
       ON cc.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'public'
  AND tc.table_name IN ('categories', 'events', 'users', 'registrations', 'reviews')
  AND tc.constraint_name NOT LIKE '%_not_null'
GROUP BY tc.table_name, tc.constraint_type, tc.constraint_name,
         ccu.table_name, cc.check_clause
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- (c) Rows in every table
SELECT 'categories' AS table_name, COUNT(*) AS rows FROM categories
UNION ALL SELECT 'events', COUNT(*) FROM events
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'registrations', COUNT(*) FROM registrations
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews;
