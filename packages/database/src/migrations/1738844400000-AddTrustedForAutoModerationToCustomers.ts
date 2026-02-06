import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddTrustedForAutoModerationToCustomers1738844400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add is_trusted_for_auto_moderation column
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'is_trusted_for_auto_moderation',
        type: 'boolean',
        default: false,
        isNullable: false,
      }),
    );

    // Add trusted_at column
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'trusted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Add trusted_by_admin_id column
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'trusted_by_admin_id',
        type: 'uuid',
        isNullable: true,
      }),
    );

    console.log('✅ Added is_trusted_for_auto_moderation, trusted_at, trusted_by_admin_id columns to customers table');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('customers', 'trusted_by_admin_id');
    await queryRunner.dropColumn('customers', 'trusted_at');
    await queryRunner.dropColumn('customers', 'is_trusted_for_auto_moderation');
  }
}
