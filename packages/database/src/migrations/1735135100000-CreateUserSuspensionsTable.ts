import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateUserSuspensionsTable1735135100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_suspensions',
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
            name: 'suspension_type',
            type: 'enum',
            enum: ['TEMPORARY', 'PERMANENT'],
          },
          {
            name: 'reason',
            type: 'enum',
            enum: [
              'SPAM',
              'FRAUD',
              'INAPPROPRIATE_CONTENT',
              'TERMS_VIOLATION',
              'MULTIPLE_VIOLATIONS',
              'USER_REQUEST',
              'OTHER',
            ],
          },
          {
            name: 'reason_details',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'starts_at',
            type: 'timestamp',
          },
          {
            name: 'ends_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'suspended_by_id',
            type: 'uuid',
          },
          {
            name: 'lifted_by_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'lifted_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'lift_reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    // Create index
    await queryRunner.createIndex(
      'user_suspensions',
      new TableIndex({
        name: 'IDX_user_suspensions_customer_id_is_active',
        columnNames: ['customer_id', 'is_active'],
      }),
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'user_suspensions',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedTableName: 'customers',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'user_suspensions',
      new TableForeignKey({
        columnNames: ['suspended_by_id'],
        referencedTableName: 'admin_users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'user_suspensions',
      new TableForeignKey({
        columnNames: ['lifted_by_id'],
        referencedTableName: 'admin_users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_suspensions');
  }
}
