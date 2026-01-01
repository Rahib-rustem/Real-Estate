import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateRefundsTable1735132100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'refunds',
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
            name: 'amount',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'reason',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'status',
            type: 'varchar',
            length: '50',
            default: "'PENDING'",
          },
          {
            name: 'initiated_by_id',
            type: 'uuid',
          },
          {
            name: 'stripe_refund_id',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'failure_reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'processed_at',
            type: 'timestamp',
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
    //   'refunds',
    //   new TableForeignKey({
    //     columnNames: ['transaction_id'],
    //     referencedColumnNames: ['id'],
    //     referencedTableName: 'transactions',
    //     onDelete: 'CASCADE',
    //   }),
    // );

    await queryRunner.createForeignKey(
      'refunds',
      new TableForeignKey({
        columnNames: ['initiated_by_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'RESTRICT',
      }),
    );

    // Add indexes
    await queryRunner.query(`CREATE INDEX idx_refunds_status ON refunds(status)`);
    await queryRunner.query(`CREATE INDEX idx_refunds_transaction ON refunds(transaction_id)`);
    await queryRunner.query(
      `CREATE INDEX idx_refunds_stripe_refund ON refunds(stripe_refund_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_refunds_stripe_refund`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_refunds_transaction`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_refunds_status`);
    await queryRunner.dropTable('refunds');
  }
}
