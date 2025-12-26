import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateTicketMessagesTable1735133200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'ticket_messages',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'ticket_id',
            type: 'uuid',
          },
          {
            name: 'sender_type',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'sender_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'message',
            type: 'text',
          },
          {
            name: 'attachments',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'is_internal',
            type: 'boolean',
            default: false,
          },
          {
            name: 'is_read',
            type: 'boolean',
            default: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Add foreign key
    await queryRunner.createForeignKey(
      'ticket_messages',
      new TableForeignKey({
        columnNames: ['ticket_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'support_tickets',
        onDelete: 'CASCADE',
      }),
    );

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX idx_ticket_messages_ticket ON ticket_messages(ticket_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_ticket_messages_is_read ON ticket_messages(is_read)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_ticket_messages_created_at ON ticket_messages(created_at)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_ticket_messages_created_at`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_ticket_messages_is_read`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_ticket_messages_ticket`);
    await queryRunner.dropTable('ticket_messages');
  }
}
