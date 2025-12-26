import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateEmailTemplatesTable1735134200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'email_templates',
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
            length: '255',
          },
          {
            name: 'slug',
            type: 'varchar',
            length: '100',
            isUnique: true,
          },
          {
            name: 'type',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'subject',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'html_body',
            type: 'text',
          },
          {
            name: 'text_body',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'variables',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'from_name',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'from_email',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'reply_to',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'is_default',
            type: 'boolean',
            default: false,
          },
          {
            name: 'created_by_id',
            type: 'uuid',
          },
          {
            name: 'last_used_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'usage_count',
            type: 'int',
            default: 0,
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

    // Add foreign key
    await queryRunner.createForeignKey(
      'email_templates',
      new TableForeignKey({
        columnNames: ['created_by_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'RESTRICT',
      }),
    );

    // Create indexes
    await queryRunner.query(`CREATE INDEX idx_email_templates_slug ON email_templates(slug)`);
    await queryRunner.query(`CREATE INDEX idx_email_templates_type ON email_templates(type)`);
    await queryRunner.query(
      `CREATE INDEX idx_email_templates_is_active ON email_templates(is_active)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_email_templates_is_active`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_email_templates_type`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_email_templates_slug`);
    await queryRunner.dropTable('email_templates');
  }
}
