import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBalanceCheckConstraint1770800000000 implements MigrationInterface {
  name = 'AddBalanceCheckConstraint1770800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Ensure no negative balances exist before adding constraint
    await queryRunner.query(
      `UPDATE personal_accounts SET balance = 0 WHERE balance < 0`,
    );

    // Add CHECK constraint to prevent negative balances at the database level
    await queryRunner.query(
      `ALTER TABLE "personal_accounts" ADD CONSTRAINT "chk_balance_non_negative" CHECK (balance >= 0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "personal_accounts" DROP CONSTRAINT IF EXISTS "chk_balance_non_negative"`,
    );
  }
}
