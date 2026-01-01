import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddValidationColumnsToListings1735240100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add validation_score column
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN "validation_score" DECIMAL(3,2) NULL
    `);

    // Add rejection_reason column
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN "rejection_reason" TEXT NULL
    `);

    // Add flagged_for_review column
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN "flagged_for_review" boolean NOT NULL DEFAULT false
    `);

    // Create index on flagged_for_review
    await queryRunner.query(`
      CREATE INDEX "idx_listings_flagged_for_review" ON "listings" ("flagged_for_review")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX "idx_listings_flagged_for_review"
    `);

    // Remove columns
    await queryRunner.query(`
      ALTER TABLE "listings"
      DROP COLUMN "flagged_for_review"
    `);

    await queryRunner.query(`
      ALTER TABLE "listings"
      DROP COLUMN "rejection_reason"
    `);

    await queryRunner.query(`
      ALTER TABLE "listings"
      DROP COLUMN "validation_score"
    `);
  }
}
