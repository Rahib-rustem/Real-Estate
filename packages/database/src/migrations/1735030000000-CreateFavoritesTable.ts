import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFavoritesTable1735030000000 implements MigrationInterface {
  name = 'CreateFavoritesTable1735030000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create favorites table
    await queryRunner.query(`
      CREATE TABLE "favorites" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "listing_id" uuid NOT NULL,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "fk_favorites_user" FOREIGN KEY ("user_id") REFERENCES "customers"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_favorites_listing" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE,
        CONSTRAINT "uq_favorites_user_listing" UNIQUE ("user_id", "listing_id")
      );
    `);

    // Create indexes for better query performance
    await queryRunner.query(`
      CREATE INDEX "idx_favorites_user_id" ON "favorites" ("user_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_favorites_listing_id" ON "favorites" ("listing_id");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_favorites_listing_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_favorites_user_id";`);

    // Drop favorites table
    await queryRunner.query(`DROP TABLE IF EXISTS "favorites";`);
  }
}
