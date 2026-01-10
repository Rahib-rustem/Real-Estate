import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateAdminNotificationsTable1767983000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "notification_type_enum" AS ENUM('info', 'success', 'warning', 'error');
    `);

    await queryRunner.query(`
      CREATE TYPE "notification_category_enum" AS ENUM('listing', 'user', 'system', 'moderation', 'transaction');
    `);

    // Create table
    await queryRunner.createTable(
      new Table({
        name: 'admin_notifications',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'admin_user_id',
            type: 'uuid',
            isNullable: true,
            comment: 'null = notification for all admins',
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['info', 'success', 'warning', 'error'],
            default: "'info'",
          },
          {
            name: 'category',
            type: 'enum',
            enum: ['listing', 'user', 'system', 'moderation', 'transaction'],
            isNullable: true,
          },
          {
            name: 'title',
            type: 'varchar',
            length: '500',
          },
          {
            name: 'message',
            type: 'text',
          },
          {
            name: 'read',
            type: 'boolean',
            default: false,
          },
          {
            name: 'read_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'link',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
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

    // Create indexes
    await queryRunner.createIndex(
      'admin_notifications',
      new TableIndex({
        name: 'idx_admin_notifications_read_created',
        columnNames: ['read', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'admin_notifications',
      new TableIndex({
        name: 'idx_admin_notifications_category_created',
        columnNames: ['category', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'admin_notifications',
      new TableIndex({
        name: 'idx_admin_notifications_admin_user_read',
        columnNames: ['admin_user_id', 'read'],
      }),
    );

    await queryRunner.createIndex(
      'admin_notifications',
      new TableIndex({
        name: 'idx_admin_notifications_created_at',
        columnNames: ['created_at'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('admin_notifications', true);
    await queryRunner.query(`DROP TYPE IF EXISTS "notification_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "notification_category_enum"`);
  }
}

