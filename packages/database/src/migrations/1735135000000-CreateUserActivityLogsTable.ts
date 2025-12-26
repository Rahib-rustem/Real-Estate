import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateUserActivityLogsTable1735135000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_activity_logs',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'customer_id',
            type: 'uuid',
          },
          {
            name: 'activity_type',
            type: 'enum',
            enum: [
              'LOGIN',
              'LOGOUT',
              'PASSWORD_CHANGE',
              'PROFILE_UPDATE',
              'LISTING_CREATED',
              'LISTING_UPDATED',
              'LISTING_DELETED',
              'TRANSACTION_COMPLETED',
              'PROMOTION_PURCHASED',
              'ACCOUNT_SUSPENDED',
              'ACCOUNT_BANNED',
              'ACCOUNT_UNBANNED',
              'EMAIL_SENT',
              'SMS_SENT',
              'OTHER',
            ],
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'ip_address',
            type: 'varchar',
            length: '45',
            isNullable: true,
          },
          {
            name: 'user_agent',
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
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'user_activity_logs',
      new TableIndex({
        name: 'IDX_user_activity_logs_customer_id_created_at',
        columnNames: ['customer_id', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'user_activity_logs',
      new TableIndex({
        name: 'IDX_user_activity_logs_activity_type_created_at',
        columnNames: ['activity_type', 'created_at'],
      }),
    );

    // Create foreign key
    await queryRunner.createForeignKey(
      'user_activity_logs',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedTableName: 'customers',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_activity_logs');
  }
}
