-- 09_seed_dummy_data.sql

-- This script provides a comprehensive way to seed dummy data for testing.
-- It ensures that dummy admin and auditor users, and a dummy station exist,
-- and then uses their IDs to create dummy inspections and audits.

-- Ensure bcrypt is supported by your PostgreSQL instance if not already
-- CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Dummy Hashed Password for 'password'
-- Generated using Node.js:
-- const bcrypt = require('bcryptjs');
-- bcrypt.hashSync('password', 10);
-- The hash below is for 'password'
DO $$
DECLARE
    admin_user_id UUID;
    auditor_user_id UUID; -- Added for auditor user
    dummy_station_id UUID;
    hashed_password TEXT := '$2a$10$C8KHBDKHvJdzcyf8x6nGZOsDB4JmakYpiE3QUJQP56uOJdXUmAO32'; -- Hash for 'password'
BEGIN
    -- 1. Create a dummy admin user if not exists
    INSERT INTO users (id, email, password_hash, role)
    VALUES (gen_random_uuid(), 'dummy_admin@example.com', hashed_password, 'admin')
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
    RETURNING id INTO admin_user_id;

    RAISE NOTICE 'Dummy Admin User ID: %', admin_user_id;

    -- 1.5. Create a dummy auditor user if not exists
    INSERT INTO users (id, email, password_hash, role)
    VALUES (gen_random_uuid(), 'dummy_auditor@example.com', hashed_password, 'auditor')
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
    RETURNING id INTO auditor_user_id;

    RAISE NOTICE 'Dummy Auditor User ID: %', auditor_user_id;

    -- 2. Create a dummy station if not exists
    INSERT INTO stations (id, name, province, city, road_name)
    VALUES (gen_random_uuid(), 'Central Station', 'Example Province', 'Example City', 'Main Road 123')
    RETURNING id INTO dummy_station_id;

    RAISE NOTICE 'Dummy Station ID: %', dummy_station_id;

    -- 3. Insert dummy inspection records
    INSERT INTO inspections (id, type, inspection_date, notes, checks, user_id, station_id) VALUES
    (gen_random_uuid(), 'daily', '2025-12-01', 'Routine daily check completed.', '{"lights": true, "fuel_levels": true}', admin_user_id, dummy_station_id),
    (gen_random_uuid(), 'weekly', '2025-12-03', 'Weekly safety inspection.', '{"fire_extinguisher": true, "spill_kit": false}', admin_user_id, dummy_station_id),
    (gen_random_uuid(), 'monthly', '2025-11-15', 'Monthly equipment check.', '{"pump_calibration": true, "hoses_condition": true}', admin_user_id, dummy_station_id)
    ON CONFLICT (id) DO NOTHING;

    -- 4. Insert dummy audit records
    INSERT INTO audits (id, auditor_id, station_id, audit_data) VALUES
    (gen_random_uuid(), admin_user_id, dummy_station_id, '{"checklist": {"section-1-item-1": true, "section-1-item-2": false}, "notes": "Initial audit notes."}'),
    (gen_random_uuid(), admin_user_id, NULL, '{"checklist": {"section-1-item-1": true, "section-2-item-1": true}, "notes": "Global audit by admin."}'),
    (gen_random_uuid(), auditor_user_id, dummy_station_id, '{"checklist": {"auditor-section-1-item-1": true}, "notes": "Audit by dummy auditor."}') -- New auditor audit
    ON CONFLICT (id) DO NOTHING;

    RAISE NOTICE 'Dummy data seeding complete.';
END$$;