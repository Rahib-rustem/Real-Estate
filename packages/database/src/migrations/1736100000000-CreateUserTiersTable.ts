import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateUserTiersTable1736100000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create user_tiers table
    await queryRunner.createTable(
      new Table({
        name: 'user_tiers',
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
            isNullable: false,
          },
          {
            name: 'tier',
            type: 'enum',
            enum: ['new', 'verified', 'premium', 'agent'],
            default: "'new'",
          },
          {
            name: 'upgraded_at',
            type: 'timestamp',
            isNullable: true,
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

    // Create indexes
    await queryRunner.createIndex(
      'user_tiers',
      new TableIndex({
        name: 'IDX_user_tiers_customer_id',
        columnNames: ['customer_id'],
      }),
    );

    // Create foreign key
    await queryRunner.createForeignKey(
      'user_tiers',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key
    const table = await queryRunner.getTable('user_tiers');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('customer_id') !== -1,
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('user_tiers', foreignKey);
    }

    // Drop indexes
    await queryRunner.dropIndex('user_tiers', 'IDX_user_tiers_customer_id');

    // Drop table
    await queryRunner.dropTable('user_tiers');
  }
}

