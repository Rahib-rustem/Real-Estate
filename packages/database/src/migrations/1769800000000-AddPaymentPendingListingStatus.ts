import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPaymentPendingListingStatus1769800000000 implements MigrationInterface {
  name = 'AddPaymentPendingListingStatus1769800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum e
          JOIN pg_type t ON e.enumtypid = t.oid
          WHERE t.typname = 'listing_status_enum' AND e.enumlabel = 'payment_pending'
        ) THEN
          ALTER TYPE "listing_status_enum" ADD VALUE 'payment_pending';
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL does not support removing enum values easily.
    // Would require recreating the type and column. Leave as no-op for safety.
  }
}
