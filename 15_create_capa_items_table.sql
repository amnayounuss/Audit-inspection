-- 15_create_capa_items_table.sql

CREATE TABLE capa_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    corrective_action TEXT,
    preventive_action TEXT,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'open',
    due_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Optional: Index on audit_id for faster lookup of CAPA items related to an audit
CREATE INDEX idx_capa_audit_id ON capa_items(audit_id);

-- Optional: Index on assigned_to for faster lookup of CAPA items assigned to a user
CREATE INDEX idx_capa_assigned_to ON capa_items(assigned_to);

-- Optional: Check constraint for status
ALTER TABLE capa_items
ADD CONSTRAINT chk_capa_status CHECK (status IN ('open', 'in progress', 'closed', 'verified', 'cancelled'));
