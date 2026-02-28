import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Part 2: Remap existing tracks to new categories. Runs after enum values exist.
 */
export class RemapMusicCategories1773000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'KLASSIK' WHERE "category" IN ('JAZZ', 'CLASSICAL')`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'SAKIT' WHERE "category" = 'AMBIENT'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'ENERJILI' WHERE "category" = 'POP'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'MODERN' WHERE "category" = 'ELECTRONIC'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'DIGER' WHERE "category" = 'OTHER'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'CLASSICAL' WHERE "category" = 'KLASSIK'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'AMBIENT' WHERE "category" = 'SAKIT'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'POP' WHERE "category" = 'ENERJILI'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'ELECTRONIC' WHERE "category" = 'MODERN'`);
    await queryRunner.query(`UPDATE "background_music_tracks" SET "category" = 'OTHER' WHERE "category" = 'DIGER'`);
  }
}
