import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserTypeAndOwnerType1733500000000 implements MigrationInterface {
  name = 'AddUserTypeAndOwnerType1733500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for user type
    await queryRunner.query(`
      CREATE TYPE "user_type_enum" AS ENUM('owner', 'agent');
    `);

    // Create enum type for owner type
    await queryRunner.query(`
      CREATE TYPE "owner_type_enum" AS ENUM('owner', 'agent');
    `);

    // Add user_type column to customers table
    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "user_type" user_type_enum NOT NULL DEFAULT 'owner';
    `);

    // Add agency_name and agency_description columns to customers table
    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_name" VARCHAR(255);
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_description" TEXT;
    `);

    // Add agency logo, banner, address, and working hours columns
    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_logo_url" VARCHAR(500);
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_banner_url" VARCHAR(500);
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_address" VARCHAR(500);
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" 
      ADD COLUMN "agency_working_hours" VARCHAR(255);
    `);

    // Create index for user type
    await queryRunner.query(`
      CREATE INDEX "idx_customers_user_type" ON "customers" ("user_type");
    `);

    // Add owner_type column to listings table
    await queryRunner.query(`
      ALTER TABLE "listings" 
      ADD COLUMN "owner_type" owner_type_enum;
    `);

    // Create index for owner type
    await queryRunner.query(`
      CREATE INDEX "idx_listings_owner_type" ON "listings" ("owner_type");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_listings_owner_type";
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_customers_user_type";
    `);

    // Drop columns from listings
    await queryRunner.query(`
      ALTER TABLE "listings" DROP COLUMN IF EXISTS "owner_type";
    `);

    // Drop columns from customers
    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_working_hours";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_address";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_banner_url";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_logo_url";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_description";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "agency_name";
    `);

    await queryRunner.query(`
      ALTER TABLE "customers" DROP COLUMN IF EXISTS "user_type";
    `);

    // Drop enum types
    await queryRunner.query(`
      DROP TYPE IF EXISTS "owner_type_enum";
    `);

    await queryRunner.query(`
      DROP TYPE IF EXISTS "user_type_enum";
    `);
  }
}

