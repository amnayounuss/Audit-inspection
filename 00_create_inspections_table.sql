-- Create the 'inspections' table
-- This table will store all the inspection records.

CREATE TABLE inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    inspection_date DATE NOT NULL,
    notes TEXT,
    "timestamp" TIMESTAMPTZ DEFAULT NOW(),
    checks JSONB
);

-- Optional: Add an index on the timestamp for faster sorting of records
CREATE INDEX idx_inspections_timestamp ON inspections("timestamp" DESC);

-- Optional: Add an index on the type for faster filtering
CREATE INDEX idx_inspections_type ON inspections(type);

-- Example of how to insert a record (for testing purposes):
-- INSERT INTO inspections (type, inspection_date, notes, checks) VALUES
-- ('daily', '2025-12-04', 'All systems normal.', '{"daily-1-1": true, "daily-1-2": true, "daily-1-3": false}');
