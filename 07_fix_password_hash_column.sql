-- 07_fix_password_hash_column.sql

-- This script ensures the password_hash column in the users table is long enough
-- to store a standard bcrypt hash (60 characters). A common issue leading to
-- persistent password mismatches is the hash being truncated by the database.

ALTER TABLE users
ALTER COLUMN password_hash TYPE VARCHAR(255);

COMMENT ON COLUMN users.password_hash IS 'The user''s hashed password. Changed to VARCHAR(255) to ensure bcrypt hashes are not truncated.';
