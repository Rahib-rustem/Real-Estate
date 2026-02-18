import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds PostgreSQL full-text search (tsvector) to listings.
 * Uses a generated column + GIN index for fast text search.
 * Searches across: title, description, city, district, street.
 *
 * The 'simple' config is used for Azerbaijani text (no stemmer available).
 * This replaces ILIKE %search% which cannot use indexes.
 */
export class AddFullTextSearchVector1770900000000 implements MigrationInterface {
  name = 'AddFullTextSearchVector1770900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add tsvector column to listings
    await queryRunner.query(`
      ALTER TABLE "listings"
      ADD COLUMN IF NOT EXISTS "search_vector" tsvector
    `);

    // Create GIN index for fast full-text search
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_listings_search_vector"
      ON "listings" USING GIN ("search_vector")
    `);

    // Create function to build search vector from listing + address
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION listings_search_vector_update() RETURNS trigger AS $$
      DECLARE
        addr_city TEXT := '';
        addr_district TEXT := '';
        addr_street TEXT := '';
      BEGIN
        -- Fetch address fields
        SELECT COALESCE(a.city, ''), COALESCE(a.district, ''), COALESCE(a.street, '')
        INTO addr_city, addr_district, addr_street
        FROM addresses a
        WHERE a.id = NEW.address_id;

        -- Build weighted tsvector: title (A), city+district (B), description+street (C)
        NEW.search_vector :=
          setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
          setweight(to_tsvector('simple', addr_city || ' ' || addr_district), 'B') ||
          setweight(to_tsvector('simple', COALESCE(NEW.description, '') || ' ' || addr_street), 'C');

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    // Create trigger to auto-update search_vector on listing insert/update
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_listings_search_vector ON "listings"
    `);
    await queryRunner.query(`
      CREATE TRIGGER trg_listings_search_vector
      BEFORE INSERT OR UPDATE OF title, description, address_id
      ON "listings"
      FOR EACH ROW
      EXECUTE FUNCTION listings_search_vector_update()
    `);

    // Also create trigger on addresses to update related listing's vector
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION addresses_update_listing_vector() RETURNS trigger AS $$
      BEGIN
        UPDATE "listings" SET updated_at = NOW()
        WHERE address_id = NEW.id;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_addresses_update_listing_vector ON "addresses"
    `);
    await queryRunner.query(`
      CREATE TRIGGER trg_addresses_update_listing_vector
      AFTER UPDATE OF city, district, street
      ON "addresses"
      FOR EACH ROW
      EXECUTE FUNCTION addresses_update_listing_vector()
    `);

    // Backfill search_vector for existing listings
    await queryRunner.query(`
      UPDATE "listings" l SET search_vector =
        setweight(to_tsvector('simple', COALESCE(l.title, '')), 'A') ||
        setweight(to_tsvector('simple', COALESCE(a.city, '') || ' ' || COALESCE(a.district, '')), 'B') ||
        setweight(to_tsvector('simple', COALESCE(l.description, '') || ' ' || COALESCE(a.street, '')), 'C')
      FROM "addresses" a
      WHERE a.id = l.address_id
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER IF EXISTS trg_addresses_update_listing_vector ON "addresses"`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS addresses_update_listing_vector()`);
    await queryRunner.query(`DROP TRIGGER IF EXISTS trg_listings_search_vector ON "listings"`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS listings_search_vector_update()`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_listings_search_vector"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "search_vector"`);
  }
}
