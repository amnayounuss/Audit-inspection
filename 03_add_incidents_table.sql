-- 03_add_incidents_table.sql

-- Step 1: Create the 'incidents' table
CREATE TABLE incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    priority VARCHAR(50) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    reported_by_user_id UUID NOT NULL,
    station_id UUID, -- Incident can be global or tied to a station
    reported_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ, -- Nullable
    attachments JSONB DEFAULT '[]'::jsonb, -- Store an array of file paths/URLs

    CONSTRAINT fk_reported_by FOREIGN KEY(reported_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_incident_station FOREIGN KEY(station_id) REFERENCES stations(id) ON DELETE SET NULL
);

-- Optional: Add indexes for better query performance
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_priority ON incidents(priority);
CREATE INDEX idx_incidents_reported_at ON incidents(reported_at DESC);
CREATE INDEX idx_incidents_reported_by_user ON incidents(reported_by_user_id);
CREATE INDEX idx_incidents_station ON incidents(station_id);

COMMENT ON TABLE incidents IS 'Stores records of incidents reported by users.';
COMMENT ON COLUMN incidents.attachments IS 'JSON array of paths/URLs to attached images and videos.';
