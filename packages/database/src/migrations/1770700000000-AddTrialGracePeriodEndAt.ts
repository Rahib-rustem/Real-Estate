import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTrialGracePeriodEndAt1770700000000 implements MigrationInterface {
  name = 'AddTrialGracePeriodEndAt1770700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_grace_period_end_at" timestamp`,
    );
    await queryRunner.query(
      `ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_grace_period_end_at" timestamp`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_grace_period_end_at"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_grace_period_end_at"`);
  }
}
