import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameUsersToCustomers1733407000000 implements MigrationInterface {
  name = 'RenameUsersToCustomers1733407000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Rename table from users to customers
    await queryRunner.query(`ALTER TABLE "users" RENAME TO "customers";`);

    // Rename index
    await queryRunner.query(`ALTER INDEX "idx_users_mobile_number" RENAME TO "idx_customers_mobile_number";`);

    // Update foreign key in listings table if it exists with a specific name
    // First, drop the old foreign key constraint if it exists
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'fk_listings_owner_id'
        ) THEN
          ALTER TABLE "listings" DROP CONSTRAINT "fk_listings_owner_id";
        END IF;
      END $$;
    `);

    // Recreate foreign key constraint (it should still reference customers now that table is renamed)
    await queryRunner.query(`
      ALTER TABLE "listings" 
      ADD CONSTRAINT "fk_listings_owner_id" 
      FOREIGN KEY ("owner_id") REFERENCES "customers"("id") ON DELETE CASCADE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'fk_listings_owner_id'
        ) THEN
          ALTER TABLE "listings" DROP CONSTRAINT "fk_listings_owner_id";
        END IF;
      END $$;
    `);

    // Rename table back from customers to users
    await queryRunner.query(`ALTER TABLE "customers" RENAME TO "users";`);

    // Rename index back
    await queryRunner.query(`ALTER INDEX "idx_customers_mobile_number" RENAME TO "idx_users_mobile_number";`);

    // Recreate foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "listings" 
      ADD CONSTRAINT "fk_listings_owner_id" 
      FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE;
    `);
  }
}

