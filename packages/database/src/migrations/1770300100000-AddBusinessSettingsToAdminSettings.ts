import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBusinessSettingsToAdminSettings1770300100000 implements MigrationInterface {
  name = 'AddBusinessSettingsToAdminSettings1770300100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "admin_settings" ADD COLUMN IF NOT EXISTS "business" jsonb NOT NULL DEFAULT '{"trialEnabled":true,"trialDurationDays":10,"trialAgencyListingQuota":15,"trialComplexListingQuota":20}'::jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admin_settings" DROP COLUMN IF EXISTS "business"`);
  }
}
