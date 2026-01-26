import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDescriptionFieldsToResidentialComplexes1735220000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add developer description fields (3 languages) - using IF NOT EXISTS for idempotency
    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "developer_description" text;
    `);

    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "developer_description_az" text;
    `);

    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "developer_description_ru" text;
    `);

    // Add location description fields (3 languages)
    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "location_description" text;
    `);

    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "location_description_az" text;
    `);

    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN IF NOT EXISTS "location_description_ru" text;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove all added columns
    await queryRunner.dropColumn('residential_complexes', 'developer_description');
    await queryRunner.dropColumn('residential_complexes', 'developer_description_az');
    await queryRunner.dropColumn('residential_complexes', 'developer_description_ru');
    await queryRunner.dropColumn('residential_complexes', 'location_description');
    await queryRunner.dropColumn('residential_complexes', 'location_description_az');
    await queryRunner.dropColumn('residential_complexes', 'location_description_ru');
  }
}
