import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordAndListingType1733335200000 implements MigrationInterface {
  name = 'AddPasswordAndListingType1733335200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add password_hash column to users table
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN "password_hash" character varying
    `);

    // Create listing_type enum
    await queryRunner.query(`
      CREATE TYPE "listing_type_enum" AS ENUM ('sale', 'rent')
    `);

    // Add listing_type column to listings table with default value
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN "listing_type" "listing_type_enum" NOT NULL DEFAULT 'rent'
    `);

    // Create index on listing_type
    await queryRunner.query(`
      CREATE INDEX "IDX_listing_type" ON "listings" ("listing_type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX "IDX_listing_type"
    `);

    // Drop listing_type column
    await queryRunner.query(`
      ALTER TABLE "listings"
      DROP COLUMN "listing_type"
    `);

    // Drop enum
    await queryRunner.query(`
      DROP TYPE "listing_type_enum"
    `);

    // Drop password_hash column
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN "password_hash"
    `);
  }
}
