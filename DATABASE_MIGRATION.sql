-- ============================================================
-- AUTOMATIC MODERATION SYSTEM - DATABASE MIGRATION
-- ============================================================
-- Run this SQL file to add all required tables and columns
-- for the automatic moderation system
-- ============================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. UPDATE EXISTING TABLES
-- ============================================================

-- Update listings table
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS auto_validated BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS validation_score DECIMAL(3, 2),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS flagged_for_review BOOLEAN DEFAULT FALSE;

-- Create index for flagged listings
CREATE INDEX IF NOT EXISTS idx_listings_flagged
  ON listings(flagged_for_review)
  WHERE flagged_for_review = TRUE;

-- Update media table
ALTER TABLE media
  ADD COLUMN IF NOT EXISTS image_hash VARCHAR(64),
  ADD COLUMN IF NOT EXISTS validation_status VARCHAR(20) DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS ai_labels JSONB;

-- Create index for image hash
CREATE INDEX IF NOT EXISTS idx_media_hash ON media(image_hash);

-- Update customers table
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS tier VARCHAR(20) DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS listings_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rejected_listings_count INTEGER DEFAULT 0;

-- Create index for tier
CREATE INDEX IF NOT EXISTS idx_customers_tier ON customers(tier);

-- ============================================================
-- 2. CREATE NEW TABLES
-- ============================================================

-- Create user_tiers table
CREATE TABLE IF NOT EXISTS user_tiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL DEFAULT 'new',
  upgraded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(customer_id)
);

-- Create index for customer_id
CREATE INDEX IF NOT EXISTS idx_user_tiers_customer ON user_tiers(customer_id);

-- Create listing_validations table
CREATE TABLE IF NOT EXISTS listing_validations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  validation_type VARCHAR(50) NOT NULL,
  is_valid BOOLEAN NOT NULL,
  severity VARCHAR(20),
  errors JSONB,
  warnings JSONB,
  validated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for listing_validations
CREATE INDEX IF NOT EXISTS idx_listing_validations_listing
  ON listing_validations(listing_id, validated_at);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'AZN',
  status VARCHAR(20) DEFAULT 'pending',
  payment_provider VARCHAR(50),
  payment_intent_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- Create indexes for transactions
CREATE INDEX IF NOT EXISTS idx_transactions_user
  ON transactions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_status
  ON transactions(status, created_at);

-- ============================================================
-- 3. INITIALIZE DATA FOR EXISTING RECORDS
-- ============================================================

-- Set default tier for existing customers
UPDATE customers
SET tier = CASE
  WHEN user_type = 'agent' THEN 'agent'
  WHEN is_verified = TRUE AND created_at < NOW() - INTERVAL '30 days' THEN 'verified'
  ELSE 'new'
END
WHERE tier IS NULL OR tier = '';

-- Set verified_at for verified users
UPDATE customers
SET verified_at = created_at
WHERE is_verified = TRUE AND verified_at IS NULL;

-- Initialize listings count
UPDATE customers c
SET listings_count = (
  SELECT COUNT(*)
  FROM listings l
  WHERE l.owner_id = c.id
)
WHERE listings_count = 0;

-- Initialize rejected listings count
UPDATE customers c
SET rejected_listings_count = (
  SELECT COUNT(*)
  FROM listings l
  WHERE l.owner_id = c.id
    AND l.status = 'rejected'
)
WHERE rejected_listings_count = 0;

-- ============================================================
-- 4. CREATE VIEWS FOR ADMIN DASHBOARD (Optional but Recommended)
-- ============================================================

-- View: Moderation statistics
CREATE OR REPLACE VIEW v_moderation_stats AS
SELECT
  COUNT(*) FILTER (WHERE status = 'pending') AS total_pending,
  COUNT(*) FILTER (WHERE status = 'published') AS total_approved,
  COUNT(*) FILTER (WHERE status = 'rejected') AS total_rejected,
  COUNT(*) FILTER (WHERE status = 'rejected' AND auto_validated = TRUE) AS auto_rejected,
  ROUND(AVG(validation_score)::numeric, 2) AS avg_validation_score,
  COUNT(*) FILTER (WHERE flagged_for_review = TRUE AND status = 'pending') AS flagged_count
FROM listings;

-- View: User tier distribution
CREATE OR REPLACE VIEW v_user_tier_distribution AS
SELECT
  tier,
  COUNT(*) AS user_count,
  SUM(listings_count) AS total_listings,
  AVG(rejected_listings_count) AS avg_rejected_listings
FROM customers
GROUP BY tier;

-- View: Revenue statistics
CREATE OR REPLACE VIEW v_revenue_stats AS
SELECT
  DATE_TRUNC('day', completed_at) AS date,
  SUM(amount) AS daily_revenue,
  COUNT(*) AS transaction_count,
  type
FROM transactions
WHERE status = 'completed'
GROUP BY DATE_TRUNC('day', completed_at), type
ORDER BY date DESC;

-- ============================================================
-- 5. CREATE FUNCTIONS FOR COMMON QUERIES (Optional)
-- ============================================================

-- Function: Get validation history for a listing
CREATE OR REPLACE FUNCTION get_validation_history(listing_uuid UUID)
RETURNS TABLE (
  validation_type VARCHAR,
  is_valid BOOLEAN,
  severity VARCHAR,
  errors JSONB,
  warnings JSONB,
  validated_at TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    lv.validation_type,
    lv.is_valid,
    lv.severity,
    lv.errors,
    lv.warnings,
    lv.validated_at
  FROM listing_validations lv
  WHERE lv.listing_id = listing_uuid
  ORDER BY lv.validated_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function: Get user statistics
CREATE OR REPLACE FUNCTION get_user_stats(user_uuid UUID)
RETURNS TABLE (
  tier VARCHAR,
  active_listings_count BIGINT,
  weekly_listings_count BIGINT,
  total_listings INTEGER,
  rejected_listings INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.tier,
    (SELECT COUNT(*)
     FROM listings l
     WHERE l.owner_id = user_uuid
       AND l.status IN ('pending', 'published', 'approved'))::BIGINT AS active_listings_count,
    (SELECT COUNT(*)
     FROM listings l
     WHERE l.owner_id = user_uuid
       AND l.created_at > NOW() - INTERVAL '7 days')::BIGINT AS weekly_listings_count,
    c.listings_count,
    c.rejected_listings_count
  FROM customers c
  WHERE c.id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 6. GRANT PERMISSIONS (Adjust based on your database user)
-- ============================================================

-- Grant permissions to your application database user
-- Replace 'apartments' with your actual database user
GRANT SELECT, INSERT, UPDATE, DELETE ON user_tiers TO apartments;
GRANT SELECT, INSERT, UPDATE, DELETE ON listing_validations TO apartments;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO apartments;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO apartments;

-- ============================================================
-- 7. VERIFICATION QUERIES
-- ============================================================

-- Run these to verify migration was successful:

-- Check if all new columns exist
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'listings'
  AND column_name IN ('auto_validated', 'validation_score', 'rejection_reason', 'flagged_for_review');

-- Check if all new tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('user_tiers', 'listing_validations', 'transactions');

-- Check tier distribution
SELECT tier, COUNT(*) FROM customers GROUP BY tier;

-- Check validation status
SELECT
  COUNT(*) as total_listings,
  COUNT(*) FILTER (WHERE auto_validated = TRUE) as auto_validated_count,
  COUNT(*) FILTER (WHERE flagged_for_review = TRUE) as flagged_count
FROM listings;

-- ============================================================
-- MIGRATION COMPLETE!
-- ============================================================

-- To rollback (if needed):
/*
-- Drop new tables
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF NOT EXISTS listing_validations CASCADE;
DROP TABLE IF EXISTS user_tiers CASCADE;

-- Drop new columns from listings
ALTER TABLE listings
  DROP COLUMN IF EXISTS auto_validated,
  DROP COLUMN IF EXISTS validation_score,
  DROP COLUMN IF EXISTS rejection_reason,
  DROP COLUMN IF EXISTS flagged_for_review;

-- Drop new columns from media
ALTER TABLE media
  DROP COLUMN IF EXISTS image_hash,
  DROP COLUMN IF EXISTS validation_status,
  DROP COLUMN IF EXISTS ai_labels;

-- Drop new columns from customers
ALTER TABLE customers
  DROP COLUMN IF EXISTS tier,
  DROP COLUMN IF EXISTS verified_at,
  DROP COLUMN IF EXISTS listings_count,
  DROP COLUMN IF EXISTS rejected_listings_count;

-- Drop views
DROP VIEW IF EXISTS v_moderation_stats;
DROP VIEW IF EXISTS v_user_tier_distribution;
DROP VIEW IF EXISTS v_revenue_stats;

-- Drop functions
DROP FUNCTION IF EXISTS get_validation_history(UUID);
DROP FUNCTION IF EXISTS get_user_stats(UUID);
*/
