import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds CHECK constraints to service_balances and listing_balances tables
 * to prevent invalid states at the database level.
 */
export class AddServiceAndListingBalanceConstraints1771000000000 implements MigrationInterface {
  name = 'AddServiceAndListingBalanceConstraints1771000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Fix any invalid data before adding constraints
    await queryRunner.query(`UPDATE service_balances SET balance = 0 WHERE balance < 0`);
    await queryRunner.query(`UPDATE listing_balances SET used = 0 WHERE used < 0`);
    await queryRunner.query(`UPDATE listing_balances SET quota = 0 WHERE quota < 0`);
    await queryRunner.query(`UPDATE listing_balances SET used = quota WHERE used > quota`);

    // service_balances: balance must be non-negative
    await queryRunner.query(
      `ALTER TABLE "service_balances" ADD CONSTRAINT "chk_service_balance_non_negative" CHECK (balance >= 0)`,
    );

    // listing_balances: quota must be non-negative
    await queryRunner.query(
      `ALTER TABLE "listing_balances" ADD CONSTRAINT "chk_listing_quota_non_negative" CHECK (quota >= 0)`,
    );

    // listing_balances: used must be non-negative and not exceed quota
    await queryRunner.query(
      `ALTER TABLE "listing_balances" ADD CONSTRAINT "chk_listing_used_non_negative" CHECK (used >= 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "listing_balances" ADD CONSTRAINT "chk_listing_used_lte_quota" CHECK (used <= quota)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "listing_balances" DROP CONSTRAINT IF EXISTS "chk_listing_used_lte_quota"`);
    await queryRunner.query(`ALTER TABLE "listing_balances" DROP CONSTRAINT IF EXISTS "chk_listing_used_non_negative"`);
    await queryRunner.query(`ALTER TABLE "listing_balances" DROP CONSTRAINT IF EXISTS "chk_listing_quota_non_negative"`);
    await queryRunner.query(`ALTER TABLE "service_balances" DROP CONSTRAINT IF EXISTS "chk_service_balance_non_negative"`);
  }
}
