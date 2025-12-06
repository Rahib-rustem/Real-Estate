import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPropertyCategoryToListings1733409000000 implements MigrationInterface {
  name = 'AddPropertyCategoryToListings1733409000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for property category
    await queryRunner.query(`
      CREATE TYPE "property_category_enum" AS ENUM('all', 'apartments', 'houses', 'new_construction', 'commercial', 'land');
    `);

    // Add property_category column to listings table
    await queryRunner.query(`
      ALTER TABLE "listings" 
      ADD COLUMN "property_category" property_category_enum;
    `);

    // Create index for property category
    await queryRunner.query(`
      CREATE INDEX "idx_listings_property_category" ON "listings" ("property_category");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_listings_property_category";
    `);

    // Drop column
    await queryRunner.query(`
      ALTER TABLE "listings" DROP COLUMN IF EXISTS "property_category";
    `);

    // Drop enum type
    await queryRunner.query(`
      DROP TYPE IF EXISTS "property_category_enum";
    `);
  }
}

