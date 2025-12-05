import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveListingIdFromAddress1733405000000 implements MigrationInterface {
  name = 'RemoveListingIdFromAddress1733405000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remove the listing_id column from addresses table
    // This breaks the circular dependency between listings and addresses
    await queryRunner.query(`
      ALTER TABLE "addresses" DROP COLUMN IF EXISTS "listing_id";
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Add the column back if we need to rollback
    await queryRunner.query(`
      ALTER TABLE "addresses" ADD COLUMN "listing_id" uuid;
    `);

    await queryRunner.query(`
      ALTER TABLE "addresses" ADD CONSTRAINT "UQ_listing_id" UNIQUE ("listing_id");
    `);
  }
}