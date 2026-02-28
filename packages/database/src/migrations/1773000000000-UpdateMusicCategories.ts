import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Part 1: Add new enum values. Must be separate from Part 2 because PostgreSQL
 * cannot use newly added enum values in the same transaction.
 */
export class UpdateMusicCategories1773000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'MILLI'`);
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'KLASSIK'`);
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'SAKIT'`);
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'ENERJILI'`);
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'MODERN'`);
    await queryRunner.query(`ALTER TYPE "music_category_enum" ADD VALUE IF NOT EXISTS 'DIGER'`);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Enum values cannot be removed in PostgreSQL; down is a no-op
  }
}
