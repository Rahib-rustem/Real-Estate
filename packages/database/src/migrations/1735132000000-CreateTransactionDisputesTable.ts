import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateTransactionDisputesTable1735132000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'transaction_disputes',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'transaction_id',
            type: 'uuid',
          },
          {
            name: 'customer_id',
            type: 'uuid',
          },
          {
            name: 'reason',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'description',
            type: 'text',
          },
          {
            name: 'status',
            type: 'varchar',
            length: '50',
            default: "'OPEN'",
          },
          {
            name: 'assigned_to_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'admin_notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'resolution_notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'resolved_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'resolved_by_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Add foreign keys
    // TODO: transactions table migration is missing - temporarily commented out
    // await queryRunner.createForeignKey(
    //   'transaction_disputes',
    //   new TableForeignKey({
    //     columnNames: ['transaction_id'],
    //     referencedColumnNames: ['id'],
    //     referencedTableName: 'transactions',
    //     onDelete: 'CASCADE',
    //   }),
    // );

    await queryRunner.createForeignKey(
      'transaction_disputes',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'transaction_disputes',
      new TableForeignKey({
        columnNames: ['assigned_to_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createForeignKey(
      'transaction_disputes',
      new TableForeignKey({
        columnNames: ['resolved_by_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'SET NULL',
      }),
    );

    // Add indexes
    await queryRunner.query(
      `CREATE INDEX idx_transaction_disputes_status ON transaction_disputes(status)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_transaction_disputes_assigned_to ON transaction_disputes(assigned_to_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_transaction_disputes_assigned_to`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_transaction_disputes_status`);
    await queryRunner.dropTable('transaction_disputes');
  }
}
