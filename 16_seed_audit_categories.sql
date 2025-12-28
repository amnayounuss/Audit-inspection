-- 16_seed_audit_categories.sql

-- This script seeds the audit_categories table with some default data
-- so that auditors have checklists to work with immediately.

INSERT INTO audit_categories (name, checklist_items) VALUES
('General Station Safety', '[
    {"id": "safety-item-1", "label": "Are all fire extinguishers in their designated locations and fully charged?"},
    {"id": "safety-item-2", "label": "Is the first-aid kit fully stocked and accessible?"},
    {"id": "safety-item-3", "label": "Are emergency exits clear of obstructions?"},
    {"id": "safety-item-4", "label": "Are floors clean, dry, and free of slip hazards?"},
    {"id": "safety-item-5", "label": "Is all safety signage clearly visible and in good condition?"}
]'),
('Environmental Compliance', '[
    {"id": "env-item-1", "label": "Are hazardous waste containers properly labeled and sealed?"},
    {"id": "env-item-2", "label": "Is the spill containment kit present and complete?"},
    {"id": "env-item-3", "label": "Are there any visible signs of leaks or spills around tanks and pumps?"},
    {"id": "env-item-4", "label": "Is the facility''s environmental permit documentation up-to-date and available?"}
]')
ON CONFLICT (name) DO NOTHING;

RAISE NOTICE 'Seeded default audit categories.';
