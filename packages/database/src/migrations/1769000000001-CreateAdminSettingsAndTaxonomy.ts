import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAdminSettingsAndTaxonomy1769000000001 implements MigrationInterface {
  name = 'CreateAdminSettingsAndTaxonomy1769000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "admin_settings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "general" jsonb NOT NULL,
        "branding" jsonb NOT NULL,
        "notifications" jsonb NOT NULL,
        "security" jsonb NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "taxonomy_items" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "type" VARCHAR NOT NULL,
        "name" VARCHAR(255) NOT NULL,
        "key" VARCHAR(255) NOT NULL,
        "status" VARCHAR NOT NULL DEFAULT 'active',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_taxonomy_items_type_key"
      ON "taxonomy_items" ("type", "key")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_taxonomy_items_type_key"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "taxonomy_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin_settings"`);
  }
}
