import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateTicketCategoriesTable1735133000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'ticket_categories',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '100',
          },
          {
            name: 'slug',
            type: 'varchar',
            length: '100',
            isUnique: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'color',
            type: 'varchar',
            length: '7',
            default: "'#3B82F6'",
          },
          {
            name: 'display_order',
            type: 'int',
            default: 0,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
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

    // Create index
    await queryRunner.query(
      `CREATE INDEX idx_ticket_categories_slug ON ticket_categories(slug)`,
    );

    // Insert default categories
    await queryRunner.query(`
      INSERT INTO ticket_categories (name, slug, description, color, display_order) VALUES
      ('Technical Support', 'technical-support', 'Issues with website functionality', '#EF4444', 1),
      ('Billing & Payments', 'billing-payments', 'Payment and refund inquiries', '#10B981', 2),
      ('Account Issues', 'account-issues', 'Login, password, and account problems', '#F59E0B', 3),
      ('Listing Problems', 'listing-problems', 'Issues with property listings', '#8B5CF6', 4),
      ('General Inquiry', 'general-inquiry', 'General questions and feedback', '#3B82F6', 5)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_ticket_categories_slug`);
    await queryRunner.dropTable('ticket_categories');
  }
}
