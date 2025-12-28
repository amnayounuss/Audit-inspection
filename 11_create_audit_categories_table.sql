-- 11_create_audit_categories_table.sql

-- This table stores the dynamically created audit categories and their checklist items,
-- which will be managed by admins.

CREATE TABLE audit_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    checklist_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add an index on the name for faster lookups
CREATE INDEX idx_audit_categories_name ON audit_categories(name);

-- Trigger to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp
BEFORE UPDATE ON audit_categories
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

COMMENT ON TABLE audit_categories IS 'Stores administrator-defined categories for audit checklists.';
COMMENT ON COLUMN audit_categories.checklist_items IS 'A JSON array of checklist item objects, e.g., [{"id": "item-1", "label": "Is the floor clean?"}].';
