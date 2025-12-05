import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAdminUsersTable1733406000000 implements MigrationInterface {
  name = 'CreateAdminUsersTable1733406000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create admin_users table
    await queryRunner.query(`
      CREATE TABLE "admin_users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "mobile_number" varchar NOT NULL UNIQUE,
        "password_hash" varchar NOT NULL,
        "profile_data" jsonb,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_admin_users_mobile_number" ON "admin_users" ("mobile_number");
    `);

    // Migrate existing admin users from users table (if any exist with password_hash)
    await queryRunner.query(`
      INSERT INTO "admin_users" ("id", "mobile_number", "password_hash", "profile_data", "is_active", "created_at", "updated_at")
      SELECT "id", "mobile_number", "password_hash", "profile_data", true, "created_at", "updated_at"
      FROM "users"
      WHERE "password_hash" IS NOT NULL;
    `);

    // Update admins table to reference admin_users instead of users
    // First, create new column
    await queryRunner.query(`
      ALTER TABLE "admins" ADD COLUMN "admin_user_id" uuid;
    `);

    // Copy data from user_id to admin_user_id (assuming same IDs)
    await queryRunner.query(`
      UPDATE "admins" SET "admin_user_id" = "user_id"
      WHERE "user_id" IN (SELECT "id" FROM "admin_users");
    `);

    // Create foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "admins" 
      ADD CONSTRAINT "fk_admins_admin_user_id" 
      FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE CASCADE;
    `);

    // Create index
    await queryRunner.query(`
      CREATE INDEX "idx_admins_admin_user_id" ON "admins" ("admin_user_id");
    `);

    // Drop old index and column (optional - we'll keep user_id for now for safety)
    // await queryRunner.query(`DROP INDEX IF EXISTS "idx_admins_user_id";`);
    // await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "user_id";`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert admins table
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_admins_admin_user_id";`);
    await queryRunner.query(`ALTER TABLE "admins" DROP CONSTRAINT IF EXISTS "fk_admins_admin_user_id";`);
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN IF EXISTS "admin_user_id";`);

    // Drop admin_users table
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_admin_users_mobile_number";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admin_users";`);
  }
}

