import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveSlugFromAgencies1765314435133 implements MigrationInterface {
  name = 'RemoveSlugFromAgencies1765314435133';

    public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the slug column if it exists (using IF EXISTS to avoid errors)
    // Drop index if it exists
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_agencies_slug";
    `);
    
    // Drop unique constraint if it exists
    await queryRunner.query(`
      ALTER TABLE "agencies" DROP CONSTRAINT IF EXISTS "UQ_agencies_slug";
    `);
    
    // Drop the column if it exists
    await queryRunner.query(`
      ALTER TABLE "agencies" DROP COLUMN IF EXISTS "slug";
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    // Re-add the slug column if needed (for rollback)
    const table = await queryRunner.getTable('agencies');
    if (table) {
      const slugColumn = table.findColumnByName('slug');
      if (!slugColumn) {
        await queryRunner.query(`
          ALTER TABLE "agencies" ADD COLUMN "slug" character varying;
        `);
        
        await queryRunner.query(`
          CREATE UNIQUE INDEX IF NOT EXISTS "IDX_agencies_slug" ON "agencies" ("slug");
        `);
      }
    }
  }
}
