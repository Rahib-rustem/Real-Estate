import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds CHECK constraints to individual_agent_listing_balances table
 * to prevent invalid states at the database level.
 * (Counterpart to 1771000000000 which covered service_balances and listing_balances)
 */
export class AddIndividualAgentListingBalanceConstraints1771100000000 implements MigrationInterface {
  name = 'AddIndividualAgentListingBalanceConstraints1771100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Fix any invalid data before adding constraints
    await queryRunner.query(
      `UPDATE individual_agent_listing_balances SET used = 0 WHERE used < 0`,
    );
    await queryRunner.query(
      `UPDATE individual_agent_listing_balances SET quota = 0 WHERE quota < 0`,
    );
    await queryRunner.query(
      `UPDATE individual_agent_listing_balances SET used = quota WHERE used > quota`,
    );

    // quota must be non-negative
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "individual_agent_listing_balances" ADD CONSTRAINT "chk_ia_listing_quota_non_negative" CHECK (quota >= 0);
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `);

    // used must be non-negative
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "individual_agent_listing_balances" ADD CONSTRAINT "chk_ia_listing_used_non_negative" CHECK (used >= 0);
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `);

    // used must not exceed quota
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "individual_agent_listing_balances" ADD CONSTRAINT "chk_ia_listing_used_lte_quota" CHECK (used <= quota);
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "individual_agent_listing_balances" DROP CONSTRAINT IF EXISTS "chk_ia_listing_used_lte_quota"`,
    );
    await queryRunner.query(
      `ALTER TABLE "individual_agent_listing_balances" DROP CONSTRAINT IF EXISTS "chk_ia_listing_used_non_negative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "individual_agent_listing_balances" DROP CONSTRAINT IF EXISTS "chk_ia_listing_quota_non_negative"`,
    );
  }
}
