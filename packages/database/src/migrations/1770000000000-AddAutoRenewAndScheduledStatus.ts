import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAutoRenewAndScheduledStatus1770000000000 implements MigrationInterface {
  name = 'AddAutoRenewAndScheduledStatus1770000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add auto_renew columns to user_packages table
    await queryRunner.query(`
      ALTER TABLE "user_packages"
      ADD COLUMN IF NOT EXISTS "auto_renew" boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      ALTER TABLE "user_packages"
      ADD COLUMN IF NOT EXISTS "auto_renew_failed_at" TIMESTAMP WITH TIME ZONE
    `);

    // Add 'scheduled' to promotion_status_enum
    // First check if the value already exists
    const enumExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM pg_enum
        WHERE enumlabel = 'scheduled'
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'promotion_status_enum')
      ) as exists
    `);

    if (!enumExists[0]?.exists) {
      await queryRunner.query(`
        ALTER TYPE "promotion_status_enum" ADD VALUE IF NOT EXISTS 'scheduled' BEFORE 'active'
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove auto_renew columns
    await queryRunner.query(`
      ALTER TABLE "user_packages" DROP COLUMN IF EXISTS "auto_renew_failed_at"
    `);

    await queryRunner.query(`
      ALTER TABLE "user_packages" DROP COLUMN IF EXISTS "auto_renew"
    `);

    // Note: PostgreSQL doesn't support removing enum values directly
    // The 'scheduled' enum value will remain in the database
  }
}
