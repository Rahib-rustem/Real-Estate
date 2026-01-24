import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreatePersonalAccountTables1769201500000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payment_method_enum" AS ENUM('bank_card', 'terminal', 'portmanat');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "transaction_type_enum" AS ENUM('top_up', 'purchase', 'refund');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "transaction_status_enum" AS ENUM('pending', 'completed', 'failed', 'cancelled');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create personal_accounts table
    await queryRunner.createTable(
      new Table({
        name: 'personal_accounts',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'balance',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
          },
          {
            name: 'last_updated',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create unique index for personal_accounts
    await queryRunner.createIndex(
      'personal_accounts',
      new TableIndex({
        name: 'idx_personal_accounts_user_unique',
        columnNames: ['user_id'],
        isUnique: true,
      }),
    );

    // Create foreign key for personal_accounts
    await queryRunner.createForeignKey(
      'personal_accounts',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    // Create personal_account_transactions table
    await queryRunner.createTable(
      new Table({
        name: 'personal_account_transactions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'type',
            type: 'enum',
            enumName: 'transaction_type_enum',
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'transaction_status_enum',
            default: "'pending'",
          },
          {
            name: 'payment_method',
            type: 'enum',
            enumName: 'payment_method_enum',
            isNullable: true,
          },
          {
            name: 'payment_ref',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'related_entity_type',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'related_entity_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'completed_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create indexes for personal_account_transactions
    await queryRunner.createIndex(
      'personal_account_transactions',
      new TableIndex({
        name: 'idx_personal_account_transactions_user_status',
        columnNames: ['user_id', 'status'],
      }),
    );

    await queryRunner.createIndex(
      'personal_account_transactions',
      new TableIndex({
        name: 'idx_personal_account_transactions_user_type',
        columnNames: ['user_id', 'type'],
      }),
    );

    await queryRunner.createIndex(
      'personal_account_transactions',
      new TableIndex({
        name: 'idx_personal_account_transactions_created_at',
        columnNames: ['created_at'],
      }),
    );

    // Create foreign key for personal_account_transactions
    await queryRunner.createForeignKey(
      'personal_account_transactions',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.dropForeignKey('personal_account_transactions', 'FK_personal_account_transactions_user_id');
    await queryRunner.dropForeignKey('personal_accounts', 'FK_personal_accounts_user_id');

    // Drop tables
    await queryRunner.dropTable('personal_account_transactions');
    await queryRunner.dropTable('personal_accounts');

    // Drop enum types
    await queryRunner.query(`DROP TYPE IF EXISTS "transaction_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "transaction_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payment_method_enum"`);
  }
}
