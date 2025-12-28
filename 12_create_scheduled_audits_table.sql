-- 12_create_scheduled_audits_table.sql

-- This table stores audits that have been scheduled by an admin.
-- It links an auditor, a station, and an audit category for a specific date.

CREATE TYPE audit_status AS ENUM ('scheduled', 'report_submitted', 'closed');

CREATE TABLE scheduled_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_date DATE NOT NULL,
    station_id UUID NOT NULL,
    assigned_to_id UUID NOT NULL,
    audit_category_id UUID NOT NULL,
    created_by_id UUID NOT NULL,
    status audit_status NOT NULL DEFAULT 'scheduled',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT fk_station FOREIGN KEY(station_id) REFERENCES stations(id) ON DELETE CASCADE,
    CONSTRAINT fk_assigned_to FOREIGN KEY(assigned_to_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_audit_category FOREIGN KEY(audit_category_id) REFERENCES audit_categories(id) ON DELETE CASCADE,
    CONSTRAINT fk_created_by FOREIGN KEY(created_by_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes for faster querying
CREATE INDEX idx_scheduled_audits_station_id ON scheduled_audits(station_id);
CREATE INDEX idx_scheduled_audits_assigned_to_id ON scheduled_audits(assigned_to_id);
CREATE INDEX idx_scheduled_audits_status ON scheduled_audits(status);

-- Use the existing timestamp trigger function
CREATE TRIGGER set_timestamp
BEFORE UPDATE ON scheduled_audits
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

COMMENT ON TABLE scheduled_audits IS 'Stores audits scheduled by admins for specific users, stations, and categories.';
COMMENT ON COLUMN scheduled_audits.status IS 'The current status of the scheduled audit: scheduled, report_submitted, or closed.';
