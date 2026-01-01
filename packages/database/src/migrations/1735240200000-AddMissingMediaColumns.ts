import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMissingMediaColumns1735240200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add image_hash column
    await queryRunner.query(`
      ALTER TABLE "media"
      ADD COLUMN "image_hash" VARCHAR(64) NULL
    `);

    // Create index on image_hash
    await queryRunner.query(`
      CREATE INDEX "idx_media_image_hash" ON "media" ("image_hash")
    `);

    // Add validation_status column
    await queryRunner.query(`
      ALTER TABLE "media"
      ADD COLUMN "validation_status" VARCHAR(20) NOT NULL DEFAULT 'pending'
    `);

    // Add ai_labels column
    await queryRunner.query(`
      ALTER TABLE "media"
      ADD COLUMN "ai_labels" JSONB NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop columns
    await queryRunner.query(`
      ALTER TABLE "media"
      DROP COLUMN "ai_labels"
    `);

    await queryRunner.query(`
      ALTER TABLE "media"
      DROP COLUMN "validation_status"
    `);

    // Drop index
    await queryRunner.query(`
      DROP INDEX "idx_media_image_hash"
    `);

    await queryRunner.query(`
      ALTER TABLE "media"
      DROP COLUMN "image_hash"
    `);
  }
}
