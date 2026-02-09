import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTrialListingUsed1770400000000 implements MigrationInterface {
  name = 'AddTrialListingUsed1770400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agencies" ADD COLUMN IF NOT EXISTS "trial_listing_used" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "residential_complexes" ADD COLUMN IF NOT EXISTS "trial_listing_used" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "trial_listing_used"`);
    await queryRunner.query(`ALTER TABLE "agencies" DROP COLUMN IF EXISTS "trial_listing_used"`);
  }
}
