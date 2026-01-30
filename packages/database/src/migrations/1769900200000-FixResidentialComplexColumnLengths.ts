import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixResidentialComplexColumnLengths1769900200000 implements MigrationInterface {
  name = 'FixResidentialComplexColumnLengths1769900200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Change varchar columns to TEXT to allow longer values
    // These are fields that can have long URLs or text content

    // URL fields - can be very long
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "logo_url" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "cover_image_url" TYPE TEXT`);

    // Address fields - can be long
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "address" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "main_office_address" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "sales_office_address" TYPE TEXT`);

    // Other fields that might need more space
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "landmark_nearby" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "working_hours" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "contact_phone" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "contact_email" TYPE TEXT`);

    // Also fix agencies table if it has similar issues
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "logo_url" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "banner_url" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "address" TYPE TEXT`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "working_hours" TYPE TEXT`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert to varchar(500) - note: this may fail if data is longer than 500
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "logo_url" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "cover_image_url" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "address" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "main_office_address" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "sales_office_address" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "landmark_nearby" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "working_hours" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "contact_phone" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" ALTER COLUMN "contact_email" TYPE VARCHAR(500)`);

    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "logo_url" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "banner_url" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "address" TYPE VARCHAR(500)`);
    await queryRunner.query(`ALTER TABLE "agencies" ALTER COLUMN "working_hours" TYPE VARCHAR(500)`);
  }
}
