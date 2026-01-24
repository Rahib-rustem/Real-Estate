import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOwnerIdToResidentialComplexes1769300300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD COLUMN "owner_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "residential_complexes"
      ADD CONSTRAINT "FK_residential_complexes_owner"
      FOREIGN KEY ("owner_id") REFERENCES "customers"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_residential_complexes_owner_id" ON "residential_complexes" ("owner_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_residential_complexes_owner_id"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP CONSTRAINT IF EXISTS "FK_residential_complexes_owner"`);
    await queryRunner.query(`ALTER TABLE "residential_complexes" DROP COLUMN IF EXISTS "owner_id"`);
  }
}
