-- 06_update_user_roles.sql
-- Safely update user role constraints to include 'auditor'

BEGIN;

-- Step 1: Drop existing constraint if it exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'users'
        AND c.conname = 'users_role_check'
    ) THEN
        ALTER TABLE users DROP CONSTRAINT users_role_check;
    END IF;
END$$;

-- Step 2: Add updated constraint
ALTER TABLE users
ADD CONSTRAINT users_role_check
CHECK (role IN ('admin', 'supervisor', 'auditor', 'manager'));

-- Step 3: Add documentation for DBA clarity
COMMENT ON CONSTRAINT users_role_check ON users
IS 'Ensures valid user roles: admin, supervisor, auditor.';

COMMIT;