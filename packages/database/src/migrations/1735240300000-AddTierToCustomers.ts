import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTierToCustomers1735240300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add tier column to customers table
    await queryRunner.query(`
      ALTER TABLE "customers"
      ADD COLUMN "tier" VARCHAR(20) NOT NULL DEFAULT 'new'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove tier column
    await queryRunner.query(`
      ALTER TABLE "customers"
      DROP COLUMN "tier"
    `);
  }
}
