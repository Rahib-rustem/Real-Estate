import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Add missing indexes for high-traffic queries
 * These indexes optimize common query patterns for millions of users
 */
export class AddHighTrafficIndexes1769400100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Index on Listing.residentialComplexId for filtering by complex
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_listings_residential_complex_id"
      ON "listings" ("residential_complex_id")
      WHERE "residential_complex_id" IS NOT NULL;
    `);

    // Composite index for listing searches by owner
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_listings_owner_status"
      ON "listings" ("owner_id", "status");
    `);

    // Index on Transaction.paymentIntentId for Stripe webhook lookups
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_transactions_payment_intent_id"
      ON "transactions" ("payment_intent_id")
      WHERE "payment_intent_id" IS NOT NULL;
    `);

    // Composite index for UserActivityLog queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_user_activity_log_user_type"
      ON "user_activity_logs" ("customer_id", "activity_type", "created_at" DESC);
    `);

    // Index for PersonalAccountTransaction by status and date
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_personal_account_transactions_status_date"
      ON "personal_account_transactions" ("status", "created_at" DESC);
    `);

    // Index for PersonalAccountTransaction by user and date
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_personal_account_transactions_user_date"
      ON "personal_account_transactions" ("user_id", "created_at" DESC);
    `);

    // Partial index for active listings (most common query)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_listings_active_published"
      ON "listings" ("published_at" DESC, "price")
      WHERE "status" = 'approved' AND "deleted_at" IS NULL;
    `);

    // Index for agency members lookup
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_agency_members_customer_active"
      ON "agency_members" ("customer_id", "is_active")
      WHERE "is_active" = true;
    `);

    // Index for favorites queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_favorites_user_listing"
      ON "favorites" ("user_id", "listing_id");
    `);

    // Index for media by listing and primary flag
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_media_listing_primary"
      ON "media" ("listing_id", "is_primary")
      WHERE "is_primary" = true;
    `);

    // Index for support tickets by status
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_support_tickets_status_created"
      ON "support_tickets" ("status", "created_at" DESC);
    `);

    // Index for business applications by status
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_business_applications_status_created"
      ON "business_applications" ("status", "created_at" DESC);
    `);

    // Index for residential complexes by status and featured
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_residential_complexes_status_featured"
      ON "residential_complexes" ("status", "is_featured")
      WHERE "deleted_at" IS NULL;
    `);

    // Index for user packages by user and status
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_user_packages_user_status"
      ON "user_packages" ("user_id", "status")
      WHERE "status" = 'active';
    `);

    // GiST index for geographic queries (if PostGIS is available)
    // Check if PostGIS is installed before attempting to create the index
    const postgisCheck = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'postgis'
      ) AS has_postgis;
    `);

    if (postgisCheck[0]?.has_postgis) {
      await queryRunner.query(`
        CREATE INDEX IF NOT EXISTS "idx_addresses_location_gist"
        ON "addresses" USING GIST (
          ST_MakePoint(lng::float, lat::float)
        )
        WHERE lat IS NOT NULL AND lng IS NOT NULL;
      `);
    } else {
      console.log('Note: PostGIS index creation skipped (PostGIS extension not available)');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    try {
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_addresses_location_gist";`);
    } catch (error) {
      // Ignore if PostGIS index doesn't exist
    }
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_user_packages_user_status";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_residential_complexes_status_featured";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_business_applications_status_created";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_support_tickets_status_created";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_media_listing_primary";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_favorites_user_listing";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_agency_members_customer_active";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_listings_active_published";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_personal_account_transactions_user_date";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_personal_account_transactions_status_date";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_user_activity_log_user_type";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_transactions_payment_intent_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_listings_owner_status";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_listings_residential_complex_id";`);
  }
}
