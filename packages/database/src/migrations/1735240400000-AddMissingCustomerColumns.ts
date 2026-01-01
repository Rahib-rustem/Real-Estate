import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMissingCustomerColumns1735240400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add verified_at column
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN "verified_at" TIMESTAMP NULL
    `);

    // Add listings_count column
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN "listings_count" INTEGER NOT NULL DEFAULT 0
    `);

    // Add rejected_listings_count column
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN "rejected_listings_count" INTEGER NOT NULL DEFAULT 0
    `);

    // Create index on tier (if not exists)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_tier" ON "customers" ("tier")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_customers_tier"
    `);

    // Remove columns
    await queryRunner.query(`
      ALTER TABLE "customers"
      DROP COLUMN "rejected_listings_count"
    `);

    await queryRunner.query(`
      ALTER TABLE "customers"
      DROP COLUMN "listings_count"
    `);

    await queryRunner.query(`
      ALTER TABLE "customers"
      DROP COLUMN "verified_at"
    `);
  }
}
