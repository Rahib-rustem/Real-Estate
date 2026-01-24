import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPaymentMethodToPersonalAccountTransactions1769300100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('personal_account_transactions', 'payment_method');
    if (hasColumn) return;

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payment_method_enum" AS ENUM('bank_card', 'terminal', 'portmanat');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.addColumn(
      'personal_account_transactions',
      new TableColumn({
        name: 'payment_method',
        type: 'enum',
        enumName: 'payment_method_enum',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('personal_account_transactions', 'payment_method');
    if (hasColumn) {
      await queryRunner.dropColumn('personal_account_transactions', 'payment_method');
    }
    await queryRunner.query(`DROP TYPE IF EXISTS "payment_method_enum"`);
  }
}
