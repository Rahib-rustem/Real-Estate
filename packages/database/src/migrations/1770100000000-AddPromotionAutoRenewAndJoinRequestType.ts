import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPromotionAutoRenewAndJoinRequestType1770100000000 implements MigrationInterface {
  name = 'AddPromotionAutoRenewAndJoinRequestType1770100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add auto_renew columns to promotions table
    await queryRunner.query(`
      ALTER TABLE "promotions"
      ADD COLUMN IF NOT EXISTS "auto_renew" boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      ALTER TABLE "promotions"
      ADD COLUMN IF NOT EXISTS "auto_renew_failed_at" TIMESTAMP WITH TIME ZONE
    `);

    // Create join_request_type_enum if it doesn't exist
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "join_request_type_enum" AS ENUM ('invitation', 'request');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Add request_type column to agency_join_requests table
    await queryRunner.query(`
      ALTER TABLE "agency_join_requests"
      ADD COLUMN IF NOT EXISTS "request_type" "join_request_type_enum" NOT NULL DEFAULT 'invitation'
    `);

    // Create index on request_type for faster queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_agency_join_requests_request_type"
      ON "agency_join_requests" ("request_type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_agency_join_requests_request_type"
    `);

    // Drop request_type column
    await queryRunner.query(`
      ALTER TABLE "agency_join_requests" DROP COLUMN IF EXISTS "request_type"
    `);

    // Drop enum type
    await queryRunner.query(`
      DROP TYPE IF EXISTS "join_request_type_enum"
    `);

    // Remove auto_renew columns from promotions
    await queryRunner.query(`
      ALTER TABLE "promotions" DROP COLUMN IF EXISTS "auto_renew_failed_at"
    `);

    await queryRunner.query(`
      ALTER TABLE "promotions" DROP COLUMN IF EXISTS "auto_renew"
    `);
  }
}
