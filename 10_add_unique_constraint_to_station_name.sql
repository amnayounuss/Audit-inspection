-- 10_add_unique_constraint_to_station_name.sql

-- This script adds a unique constraint to the 'name' column of the 'stations' table.
-- This is necessary to support ON CONFLICT clauses and ensure data integrity.

ALTER TABLE stations
ADD CONSTRAINT unique_station_name UNIQUE (name);

COMMENT ON CONSTRAINT unique_station_name ON stations IS 'Ensures that station names are unique.';
