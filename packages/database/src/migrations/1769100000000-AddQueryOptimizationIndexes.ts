import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQueryOptimizationIndexes1769100000000 implements MigrationInterface {
  name = 'AddQueryOptimizationIndexes1769100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Listings table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_owner_id ON listings(owner_id);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_published_at ON listings(published_at);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_property_category ON listings(property_category);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_price ON listings(price);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_listing_type ON listings(listing_type);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_expires_at ON listings(expires_at);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_created_at ON listings(created_at);
    `);

    // Address table indexes (addresses is a separate table)
    // Note: listing_id was removed from addresses table in migration 1733405000000
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_addresses_city ON addresses(city);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_addresses_district ON addresses(district) WHERE district IS NOT NULL;
    `);

    // Media table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_media_listing_id ON media(listing_id);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_media_type ON media(type);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_media_is_primary ON media(is_primary);
    `);

    // Transactions table indexes (some may already exist from CreateTransactionsTable migration)
    // Only add indexes that don't exist yet
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_transactions_payment_intent_id ON transactions(payment_intent_id) WHERE payment_intent_id IS NOT NULL;
    `);

    // Promotions table indexes (some may already exist, but IF NOT EXISTS handles that)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_listing_id ON promotions(listing_id);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_status ON promotions(status);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_type ON promotions(type);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_start_at ON promotions(start_at);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_end_at ON promotions(end_at);
    `);

    // Customers table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_customers_mobile_number ON customers(mobile_number);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_customers_user_type ON customers(user_type);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_customers_is_verified ON customers(is_verified);
    `);

    // Composite indexes for common queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_status_published 
      ON listings(status, published_at) 
      WHERE status = 'published';
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_listings_category_status 
      ON listings(property_category, status);
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_promotions_active 
      ON promotions(listing_id, status, start_at, end_at) 
      WHERE status = 'active';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop composite indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_active;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_category_status;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_status_published;
    `);

    // Drop customer indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_customers_is_verified;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_customers_user_type;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_customers_mobile_number;
    `);

    // Drop promotion indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_end_at;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_start_at;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_type;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_status;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_promotions_listing_id;
    `);

    // Drop transaction indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_transactions_payment_intent_id;
    `);

    // Drop media indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_media_is_primary;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_media_type;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_media_listing_id;
    `);

    // Drop address indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_addresses_district;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_addresses_city;
    `);

    // Drop listing indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_created_at;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_expires_at;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_listing_type;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_price;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_property_category;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_published_at;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_owner_id;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_listings_status;
    `);
  }
}
