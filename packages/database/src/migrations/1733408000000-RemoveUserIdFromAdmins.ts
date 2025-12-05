import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveUserIdFromAdmins1733408000000 implements MigrationInterface {
  name = 'RemoveUserIdFromAdmins1733408000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the old foreign key constraint on user_id if it exists
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'fk_admins_user_id'
        ) THEN
          ALTER TABLE "admins" DROP CONSTRAINT "fk_admins_user_id";
        END IF;
      END $$;
    `);

    // Drop the old index on user_id if it exists
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_admins_user_id";
    `);

    // Drop the old user_id column (only if admin_user_id exists and has data)
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'admins' AND column_name = 'admin_user_id'
        ) AND EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'admins' AND column_name = 'user_id'
        ) THEN
          ALTER TABLE "admins" DROP COLUMN "user_id";
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Re-add user_id column (nullable, as we're reverting)
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'admins' AND column_name = 'user_id'
        ) THEN
          ALTER TABLE "admins" ADD COLUMN "user_id" uuid;
        END IF;
      END $$;
    `);

    // Re-create index
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_admins_user_id" ON "admins" ("user_id");
    `);
  }
}

