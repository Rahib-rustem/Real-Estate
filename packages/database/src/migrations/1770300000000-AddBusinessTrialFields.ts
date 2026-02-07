import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBusinessTrialFields1770300000000 implements MigrationInterface {
  name = 'AddBusinessTrialFields1770300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_start_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_end_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_listing_quota" integer`);
    await queryRunner.query(`ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_is_active" boolean DEFAULT false`);

    await queryRunner.query(`ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_start_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_end_at" TIMESTAMP`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_listing_quota" integer`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_is_active" boolean DEFAULT false`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_is_active"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_listing_quota"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_end_at"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_start_at"`);

    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_is_active"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_listing_quota"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_end_at"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_start_at"`);
  }
}
