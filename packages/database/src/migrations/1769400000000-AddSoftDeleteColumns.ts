import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

/**
 * Add soft delete (deleted_at) columns to critical entities
 * This enables data recovery and preserves audit trails
 */
export class AddSoftDeleteColumns1769400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add deleted_at to customers
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Add deleted_at to listings with index
    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );
    await queryRunner.createIndex(
      'listings',
      new TableIndex({
        name: 'idx_listings_deleted_at',
        columnNames: ['deleted_at'],
        where: '"deleted_at" IS NULL',
      }),
    );

    // Add deleted_at to agencies
    await queryRunner.addColumn(
      'agencies',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Add deleted_at to admin_users
    await queryRunner.addColumn(
      'admin_users',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Add deleted_at to residential_complexes
    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Add deleted_at to personal_accounts
    await queryRunner.addColumn(
      'personal_accounts',
      new TableColumn({
        name: 'deleted_at',
        type: 'timestamptz',
        isNullable: true,
      }),
    );

    // Create partial index for active (non-deleted) customers
    await queryRunner.createIndex(
      'customers',
      new TableIndex({
        name: 'idx_customers_active',
        columnNames: ['mobile_number'],
        where: '"deleted_at" IS NULL',
      }),
    );

    // Create partial index for active agencies
    await queryRunner.createIndex(
      'agencies',
      new TableIndex({
        name: 'idx_agencies_active',
        columnNames: ['name'],
        where: '"deleted_at" IS NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes first
    await queryRunner.dropIndex('agencies', 'idx_agencies_active');
    await queryRunner.dropIndex('customers', 'idx_customers_active');
    await queryRunner.dropIndex('listings', 'idx_listings_deleted_at');

    // Drop columns
    await queryRunner.dropColumn('personal_accounts', 'deleted_at');
    await queryRunner.dropColumn('residential_complexes', 'deleted_at');
    await queryRunner.dropColumn('admin_users', 'deleted_at');
    await queryRunner.dropColumn('agencies', 'deleted_at');
    await queryRunner.dropColumn('listings', 'deleted_at');
    await queryRunner.dropColumn('customers', 'deleted_at');
  }
}
