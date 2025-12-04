import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "listing_status_enum" AS ENUM('draft', 'pending', 'approved', 'rejected', 'published', 'expired', 'archived');
    `);

    await queryRunner.query(`
      CREATE TYPE "media_type_enum" AS ENUM('image', 'video', 'floorplan', 'document');
    `);

    await queryRunner.query(`
      CREATE TYPE "promotion_type_enum" AS ENUM('highlight', 'featured', 'top_placement');
    `);

    await queryRunner.query(`
      CREATE TYPE "promotion_status_enum" AS ENUM('active', 'inactive', 'expired');
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "mobile_number" varchar NOT NULL UNIQUE,
        "is_verified" boolean NOT NULL DEFAULT false,
        "profile_data" jsonb,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_users_mobile_number" ON "users" ("mobile_number");
    `);

    // Create addresses table
    await queryRunner.query(`
      CREATE TABLE "addresses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "listing_id" uuid NOT NULL UNIQUE,
        "country" varchar NOT NULL,
        "region" varchar,
        "city" varchar NOT NULL,
        "street" varchar NOT NULL,
        "postal_code" varchar,
        "lat" decimal(10,7),
        "lng" decimal(10,7)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_addresses_country_city" ON "addresses" ("country", "city");
    `);

    // Create listings table
    await queryRunner.query(`
      CREATE TABLE "listings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "owner_id" uuid NOT NULL,
        "title" varchar NOT NULL,
        "description" text NOT NULL,
        "price" decimal(12,2) NOT NULL,
        "address_id" uuid NOT NULL,
        "status" listing_status_enum NOT NULL DEFAULT 'draft',
        "published_at" timestamp,
        "expires_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "version" integer NOT NULL DEFAULT 1,
        FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE,
        FOREIGN KEY ("address_id") REFERENCES "addresses"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_listings_owner_id" ON "listings" ("owner_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_listings_status_published_at" ON "listings" ("status", "published_at");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_listings_status_created_at" ON "listings" ("status", "created_at");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_listings_price" ON "listings" ("price");
    `);

    // Create media table
    await queryRunner.query(`
      CREATE TABLE "media" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "listing_id" uuid NOT NULL,
        "type" media_type_enum NOT NULL,
        "url" varchar NOT NULL,
        "is_primary" boolean NOT NULL DEFAULT false,
        "thumb_url" varchar,
        "meta" jsonb,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_media_listing_id" ON "media" ("listing_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_media_listing_id_is_primary" ON "media" ("listing_id", "is_primary");
    `);

    // Create promotions table
    await queryRunner.query(`
      CREATE TABLE "promotions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "listing_id" uuid NOT NULL,
        "type" promotion_type_enum NOT NULL,
        "start_at" timestamptz NOT NULL,
        "end_at" timestamptz NOT NULL,
        "status" promotion_status_enum NOT NULL DEFAULT 'active',
        "payment_ref" varchar,
        "meta" jsonb,
        FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_promotions_listing_id" ON "promotions" ("listing_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_promotions_status_dates" ON "promotions" ("status", "start_at", "end_at");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_promotions_listing_id_status" ON "promotions" ("listing_id", "status");
    `);

    // Create roles table
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL UNIQUE,
        "description" text
      );
    `);

    // Create permissions table
    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "key" varchar NOT NULL UNIQUE,
        "description" text
      );
    `);

    // Create role_permissions junction table
    await queryRunner.query(`
      CREATE TABLE "role_permissions" (
        "role_id" uuid NOT NULL,
        "permission_id" uuid NOT NULL,
        PRIMARY KEY ("role_id", "permission_id"),
        FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE,
        FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE
      );
    `);

    // Create admins table
    await queryRunner.query(`
      CREATE TABLE "admins" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "created_at" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_admins_user_id" ON "admins" ("user_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_admins_user_id_role_id" ON "admins" ("user_id", "role_id");
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "actor_id" uuid NOT NULL,
        "action" varchar NOT NULL,
        "entity_type" varchar NOT NULL,
        "entity_id" uuid NOT NULL,
        "payload" jsonb,
        "timestamp" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_actor_id_timestamp" ON "audit_logs" ("actor_id", "timestamp");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_entity_type_entity_id" ON "audit_logs" ("entity_type", "entity_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_timestamp" ON "audit_logs" ("timestamp");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admins"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "promotions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "media"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "listings"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "addresses"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "promotion_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "promotion_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "media_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "listing_status_enum"`);
  }
}

