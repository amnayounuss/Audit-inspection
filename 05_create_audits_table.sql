-- 05_create_audits_table.sql

-- This table stores the specific audit checklists submitted by auditors.
CREATE TABLE audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auditor_id UUID NOT NULL,
    station_id UUID, -- Audits can optionally be linked to a station
    audit_data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT fk_auditor FOREIGN KEY(auditor_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_station FOREIGN KEY(station_id) REFERENCES stations(id) ON DELETE SET NULL
);

CREATE INDEX idx_audits_auditor_id ON audits(auditor_id);
CREATE INDEX idx_audits_station_id ON audits(station_id);

COMMENT ON TABLE audits IS 'Stores audit checklist submissions from auditors.';
COMMENT ON COLUMN audits.audit_data IS 'The JSON data of the completed checklist.';
