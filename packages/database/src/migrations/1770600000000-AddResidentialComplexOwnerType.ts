import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddResidentialComplexOwnerType1770600000000 implements MigrationInterface {
  name = 'AddResidentialComplexOwnerType1770600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "owner_type_enum" ADD VALUE IF NOT EXISTS 'residential_complex';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL doesn't support removing enum values easily.
    // New value 'residential_complex' will remain; listings using it would need to be migrated first.
    // No-op for safety.
  }
}
