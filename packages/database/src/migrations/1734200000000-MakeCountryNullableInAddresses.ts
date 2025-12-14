import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeCountryNullableInAddresses1734200000000 implements MigrationInterface {
  name = 'MakeCountryNullableInAddresses1734200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Make country column nullable
    await queryRunner.query(`
      ALTER TABLE "addresses" ALTER COLUMN "country" DROP NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert: make country column NOT NULL again
    // First set all NULL values to default
    await queryRunner.query(`
      UPDATE "addresses" SET "country" = 'Azərbaycan' WHERE "country" IS NULL;
    `);
    await queryRunner.query(`
      ALTER TABLE "addresses" ALTER COLUMN "country" SET NOT NULL;
    `);
  }
}

