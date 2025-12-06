import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPropertyDetailsToListings1733510000000 implements MigrationInterface {
  name = 'AddPropertyDetailsToListings1733510000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add property_details JSONB column to listings table
    await queryRunner.query(`
      ALTER TABLE "listings" 
      ADD COLUMN "property_details" JSONB;
    `);

    // Add district column to addresses table
    await queryRunner.query(`
      ALTER TABLE "addresses" 
      ADD COLUMN "district" VARCHAR(255);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns
    await queryRunner.query(`
      ALTER TABLE "addresses" DROP COLUMN IF EXISTS "district";
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" DROP COLUMN IF EXISTS "property_details";
    `);
  }
}

