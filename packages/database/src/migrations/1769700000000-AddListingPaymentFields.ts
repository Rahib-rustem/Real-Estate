import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddListingPaymentFields1769700000000 implements MigrationInterface {
  name = 'AddListingPaymentFields1769700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add last_free_listing_at column to track when user used their free listing
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN IF NOT EXISTS "last_free_listing_at" TIMESTAMP WITH TIME ZONE
    `);

    // Add paid_listings_count column to track number of paid listings
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN IF NOT EXISTS "paid_listings_count" INTEGER DEFAULT 0
    `);

    // Create index for quick lookup of free listing eligibility
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_last_free_listing_at"
      ON "customers" ("last_free_listing_at")
    `);

    console.log('✅ Added listing payment fields to customers table');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_customers_last_free_listing_at"`);
    await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN IF EXISTS "paid_listings_count"`);
    await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN IF EXISTS "last_free_listing_at"`);
  }
}
