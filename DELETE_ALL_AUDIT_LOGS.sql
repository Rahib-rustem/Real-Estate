-- Delete all audit logs from the database
-- WARNING: This will permanently delete all audit log records!
-- Make sure you have a backup before running this script.

-- Option 1: Delete all records (keeps table structure)
DELETE FROM audit_logs;

-- Option 2: Truncate table (faster, resets auto-increment if any)
-- TRUNCATE TABLE audit_logs;

-- Verify deletion
SELECT COUNT(*) as remaining_logs FROM audit_logs;

