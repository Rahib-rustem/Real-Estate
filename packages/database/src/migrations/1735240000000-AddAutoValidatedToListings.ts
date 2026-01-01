import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAutoValidatedToListings1735240000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add auto_validated column to listings table
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN "auto_validated" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove auto_validated column from listings table
    await queryRunner.query(`
      ALTER TABLE "listings"
      DROP COLUMN "auto_validated"
    `);
  }
}
