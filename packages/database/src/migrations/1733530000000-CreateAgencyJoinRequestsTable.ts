import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateAgencyJoinRequestsTable1733530000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for join request status
    await queryRunner.query(`
      CREATE TYPE join_request_status_enum AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
    `);

    // Create agency_join_requests table
    await queryRunner.createTable(
      new Table({
        name: 'agency_join_requests',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'agency_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'customer_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['pending', 'approved', 'rejected', 'cancelled'],
            default: "'pending'",
          },
          {
            name: 'message',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'agency_join_requests',
      new TableForeignKey({
        columnNames: ['agency_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'agencies',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'agency_join_requests',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    // Create indexes
    await queryRunner.createIndex(
      'agency_join_requests',
      new TableIndex({
        name: 'IDX_agency_join_requests_agency_id',
        columnNames: ['agency_id'],
      }),
    );

    await queryRunner.createIndex(
      'agency_join_requests',
      new TableIndex({
        name: 'IDX_agency_join_requests_customer_id',
        columnNames: ['customer_id'],
      }),
    );

    await queryRunner.createIndex(
      'agency_join_requests',
      new TableIndex({
        name: 'IDX_agency_join_requests_status',
        columnNames: ['status'],
      }),
    );

    // Create unique constraint to prevent duplicate pending requests
    await queryRunner.query(`
      CREATE UNIQUE INDEX UQ_agency_join_requests_agency_customer_pending
      ON agency_join_requests(agency_id, customer_id)
      WHERE status = 'pending';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    const table = await queryRunner.getTable('agency_join_requests');
    if (table) {
      const foreignKeys = table.foreignKeys;
      for (const fk of foreignKeys) {
        await queryRunner.dropForeignKey('agency_join_requests', fk);
      }
    }

    // Drop table
    await queryRunner.dropTable('agency_join_requests', true);

    // Drop enum type
    await queryRunner.query(`DROP TYPE IF EXISTS join_request_status_enum;`);
  }
}

