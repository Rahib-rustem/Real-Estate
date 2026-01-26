import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Add GIN indexes for JSONB fields used in duplicate detection and filtering
 * These indexes significantly improve query performance for JSONB operations
 * 
 * GIN (Generalized Inverted Index) indexes are optimized for:
 * - JSONB containment queries (->, ->>, @>)
 * - Array operations
 * - Full-text search within JSONB
 */
export class AddJsonbGinIndexes1769500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // GIN index on listings.property_details for duplicate detection queries
    // Used for: property_details->>'contactPhone', property_details->>'roomCount', etc.
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_listings_property_details_gin"
      ON "listings" USING GIN ("property_details")
      WHERE "property_details" IS NOT NULL;
    `);

    // GIN index on customers.profile_data for profile queries
    // Used for: profile_data->>'firstName', profile_data->>'lastName', etc.
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_profile_data_gin"
      ON "customers" USING GIN ("profile_data")
      WHERE "profile_data" IS NOT NULL;
    `);

    // GIN index on audit_logs.payload for audit log searches
    // Used for: payload->>'field', payload @> '{"key": "value"}', etc.
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_audit_logs_payload_gin"
      ON "audit_logs" USING GIN ("payload")
      WHERE "payload" IS NOT NULL;
    `);

    // GIN index on audit_logs.metadata for metadata searches (if column exists)
    // Check if column exists first to avoid errors in older schemas
    const metadataColumnCheck = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'metadata'
      LIMIT 1;
    `);

    if (metadataColumnCheck && metadataColumnCheck.length > 0) {
      await queryRunner.query(`
        CREATE INDEX IF NOT EXISTS "idx_audit_logs_metadata_gin"
        ON "audit_logs" USING GIN ("metadata")
        WHERE "metadata" IS NOT NULL;
      `);
    }

    // GIN index on promotions.meta for promotion metadata queries
    // Used for: meta->>'budget', meta->>'impressions', etc.
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_promotions_meta_gin"
      ON "promotions" USING GIN ("meta")
      WHERE "meta" IS NOT NULL;
    `);

    console.log('✅ Created GIN indexes for JSONB fields');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_promotions_meta_gin";`);
    
    // Check if metadata column exists before dropping index
    const metadataColumnCheck = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'metadata'
      LIMIT 1;
    `);

    if (metadataColumnCheck && metadataColumnCheck.length > 0) {
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_audit_logs_metadata_gin";`);
    }
    
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_audit_logs_payload_gin";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_customers_profile_data_gin";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_listings_property_details_gin";`);
  }
}
