import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEntityStatusAndLinking1769900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create the entity_status_enum type
    await queryRunner.query(`
      CREATE TYPE "entity_status_enum" AS ENUM ('draft', 'pending_review', 'active', 'inactive', 'suspended')
    `);

    // Add entity_status to agencies
    await queryRunner.query(`
      ALTER TABLE "agencies"
      ADD COLUMN "entity_status" "entity_status_enum" NOT NULL DEFAULT 'draft'
    `);

    // Add owner_id to agencies
    await queryRunner.query(`
      ALTER TABLE "agencies"
      ADD COLUMN "owner_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "agencies"
      ADD CONSTRAINT "FK_agencies_owner"
      FOREIGN KEY ("owner_id") REFERENCES "customers"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_agencies_owner_id" ON "agencies" ("owner_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_agencies_entity_status" ON "agencies" ("entity_status")
    `);

    // Add entity_status to residential_complexes
    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN "entity_status" "entity_status_enum" NOT NULL DEFAULT 'draft'
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_residential_complexes_entity_status" ON "residential_complexes" ("entity_status")
    `);

    // Add entity_id to business_applications
    await queryRunner.query(`
      ALTER TABLE "business_applications"
      ADD COLUMN "entity_id" uuid NULL
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_business_applications_entity_id" ON "business_applications" ("entity_id")
    `);

    // Update existing active agencies to have 'active' entity_status
    await queryRunner.query(`
      UPDATE "agencies" SET "entity_status" = 'active' WHERE "is_active" = true
    `);

    // Update existing active residential_complexes to have 'active' entity_status
    await queryRunner.query(`
      UPDATE "residential_complexes" SET "entity_status" = 'active' WHERE "status" = 'active'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop business_applications changes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_business_applications_entity_id"`);
    await queryRunner.query(`ALTER TABLE "business_applications" DROP COLUMN IF EXISTS "entity_id"`);

    // Drop residential_complexes changes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_residential_complexes_entity_status"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "entity_status"`);

    // Drop agencies changes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_agencies_entity_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_agencies_owner_id"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP CONSTRAINT IF EXISTS "FK_agencies_owner"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "owner_id"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "entity_status"`);

    // Drop the enum type
    await queryRunner.query(`DROP TYPE IF EXISTS "entity_status_enum"`);
  }
}
