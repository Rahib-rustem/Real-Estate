import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Optimize promotion indexes for better query performance
 * Specifically optimized for:
 * - Active promotion lookups (status + date range)
 * - Promotion priority sorting queries
 * - Listing-promotion joins
 */
export class OptimizePromotionIndexes1736000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create partial index for active promotions (most common query pattern)
    // This index is optimized for queries that check: status='active' AND start_at < NOW() AND end_at > NOW()
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_promotions_active_optimized" 
      ON "promotions" ("status", "type", "end_at", "start_at") 
      WHERE "status" = 'active';
    `);

    // Create index optimized for listing-promotion joins with active status
    // Used in promotion priority sorting queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_promotions_listing_active_type" 
      ON "promotions" ("listing_id", "status", "type", "end_at") 
      WHERE "status" = 'active';
    `);

    // Create index for expiry cron job (finds expired promotions quickly)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_promotions_expiry_check" 
      ON "promotions" ("status", "end_at") 
      WHERE "status" = 'active';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_promotions_active_optimized";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_promotions_listing_active_type";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_promotions_expiry_check";`);
  }
}

