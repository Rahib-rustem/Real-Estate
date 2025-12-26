import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateBannersTable1735134100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'banners',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'image_url',
            type: 'varchar',
            length: '500',
          },
          {
            name: 'mobile_image_url',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'link_url',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'position',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'status',
            type: 'varchar',
            length: '50',
            default: "'INACTIVE'",
          },
          {
            name: 'display_order',
            type: 'int',
            default: 0,
          },
          {
            name: 'start_date',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'end_date',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'click_count',
            type: 'int',
            default: 0,
          },
          {
            name: 'impression_count',
            type: 'int',
            default: 0,
          },
          {
            name: 'target_blank',
            type: 'boolean',
            default: true,
          },
          {
            name: 'created_by_id',
            type: 'uuid',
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
      'banners',
      new TableForeignKey({
        columnNames: ['created_by_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'admin_users',
        onDelete: 'RESTRICT',
      }),
    );

    // Create indexes
    await queryRunner.query(`CREATE INDEX idx_banners_position ON banners(position)`);
    await queryRunner.query(`CREATE INDEX idx_banners_status ON banners(status)`);
    await queryRunner.query(`CREATE INDEX idx_banners_dates ON banners(start_date, end_date)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_banners_dates`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_banners_status`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_banners_position`);
    await queryRunner.dropTable('banners');
  }
}
