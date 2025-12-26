import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateResponseTemplatesTable1735133300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'response_templates',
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
            name: 'content',
            type: 'text',
          },
          {
            name: 'category_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'created_by_id',
            type: 'uuid',
          },
          {
            name: 'usage_count',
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

    // Add foreign keys
    await queryRunner.createForeignKey(
      'response_templates',
      new TableForeignKey({
        columnNames: ['category_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'ticket_categories',
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createForeignKey(
      'response_templates',
      new TableForeignKey({
        columnNames: ['created_by_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'RESTRICT',
      }),
    );

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX idx_response_templates_slug ON response_templates(slug)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_response_templates_is_active ON response_templates(is_active)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_response_templates_is_active`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_response_templates_slug`);
    await queryRunner.dropTable('response_templates');
  }
}
