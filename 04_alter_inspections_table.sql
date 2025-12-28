-- 04_alter_inspections_table.sql

-- Step 1: Add user_id and station_id columns to the inspections table
-- This assumes the 'users' and 'stations' tables exist and their primary keys are of type UUID.
-- If the primary keys are of a different type (like INT or BIGINT), this will fail.
ALTER TABLE inspections
ADD COLUMN user_id UUID,
ADD COLUMN station_id UUID;

-- Step 2: Add foreign key constraints to link to the users and stations tables
-- This ensures data integrity.
ALTER TABLE inspections
ADD CONSTRAINT fk_inspections_user
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
ADD CONSTRAINT fk_inspections_station
FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE SET NULL;

-- Step 3: Add indexes for better performance on the new foreign key columns
CREATE INDEX idx_inspections_user_id ON inspections(user_id);
CREATE INDEX idx_inspections_station_id ON inspections(station_id);

COMMENT ON COLUMN inspections.user_id IS 'The ID of the user who created the inspection.';
COMMENT ON COLUMN inspections.station_id IS 'The ID of the station where the inspection was conducted.';

-- After running this script, the server should be able to insert inspections correctly.
-- If you are still getting "numeric field overflow", it likely means that the `id` columns
-- in your `users` or `stations` tables are of a numeric type (like INTEGER or BIGINT)
-- while other parts of the database expect a UUID. You may need to migrate those tables as well.
