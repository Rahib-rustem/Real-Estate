-- Quick fix: Add metadata column to audit_logs table
-- Run this SQL script in your PostgreSQL database to add the missing column

ALTER TABLE audit_logs 
ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'audit_logs' 
AND column_name = 'metadata';

