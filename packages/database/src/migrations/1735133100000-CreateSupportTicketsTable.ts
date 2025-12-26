import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateSupportTicketsTable1735133100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'support_tickets',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'ticket_number',
            type: 'varchar',
            length: '20',
            isUnique: true,
          },
          {
            name: 'subject',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'customer_id',
            type: 'uuid',
          },
          {
            name: 'category_id',
            type: 'uuid',
          },
          {
            name: 'priority',
            type: 'varchar',
            length: '50',
            default: "'MEDIUM'",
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
            name: 'first_response_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'resolved_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'closed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'sla_due_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'is_sla_breached',
            type: 'boolean',
            default: false,
          },
          {
            name: 'metadata',
            type: 'jsonb',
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
    await queryRunner.createForeignKey(
      'support_tickets',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'support_tickets',
      new TableForeignKey({
        columnNames: ['category_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'ticket_categories',
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'support_tickets',
      new TableForeignKey({
        columnNames: ['assigned_to_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'SET NULL',
      }),
    );

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_status ON support_tickets(status)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_priority ON support_tickets(priority)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_customer ON support_tickets(customer_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_assigned_to ON support_tickets(assigned_to_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_sla_breached ON support_tickets(is_sla_breached)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_support_tickets_ticket_number ON support_tickets(ticket_number)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_ticket_number`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_sla_breached`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_assigned_to`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_customer`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_priority`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_support_tickets_status`);
    await queryRunner.dropTable('support_tickets');
  }
}
