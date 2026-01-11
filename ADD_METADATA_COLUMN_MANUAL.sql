-- Manual SQL script to add the 'metadata' column to the 'audit_logs' table
-- Run this script in your PostgreSQL database if the migration failed or hasn't been run

-- Check if the column already exists
DO $$
BEGIN
    -- Check if the 'metadata' column already exists in 'audit_logs' table
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'audit_logs'
        AND column_name = 'metadata'
    ) THEN
        -- Add the 'metadata' column as JSONB, allowing null values
        ALTER TABLE audit_logs
        ADD COLUMN metadata JSONB NULL;

        RAISE NOTICE 'Column "metadata" added to "audit_logs" table.';
    ELSE
        RAISE NOTICE 'Column "metadata" already exists in "audit_logs" table. No action taken.';
    END IF;
END
$$;

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'audit_logs'
AND column_name = 'metadata';

