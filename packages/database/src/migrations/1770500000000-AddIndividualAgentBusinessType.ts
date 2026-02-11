import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds Fərdi agent (individual agent) as a business request type.
 * - New enum value: business_service_type_enum 'individual_agent'
 * - company_name is nullable for INDIVIDUAL_AGENT (no company)
 */
export class AddIndividualAgentBusinessType1770500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "business_service_type_enum" ADD VALUE IF NOT EXISTS 'individual_agent'
    `);
    await queryRunner.query(`
      ALTER TABLE "business_applications" ALTER COLUMN "company_name" DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert company_name to NOT NULL (only safe if no individual_agent rows with null company_name)
    await queryRunner.query(`
      UPDATE "business_applications" SET "company_name" = 'Fərdi agent' WHERE "company_name" IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "business_applications" ALTER COLUMN "company_name" SET NOT NULL
    `);
    // Postgres does not support removing an enum value easily; leave enum value for safety
  }
}
