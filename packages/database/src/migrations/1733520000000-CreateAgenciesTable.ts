import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateAgenciesTable1733520000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create agencies table
    await queryRunner.createTable(
      new Table({
        name: 'agencies',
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
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'logo_url',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'banner_url',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'address',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'working_hours',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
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

    // Create indexes
    await queryRunner.createIndex(
      'agencies',
      new TableIndex({
        name: 'IDX_agencies_name',
        columnNames: ['name'],
      }),
    );

    await queryRunner.createIndex(
      'agencies',
      new TableIndex({
        name: 'IDX_agencies_is_active',
        columnNames: ['is_active'],
      }),
    );

    // Create agency_members table
    await queryRunner.createTable(
      new Table({
        name: 'agency_members',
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
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'joined_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'agency_members',
      new TableForeignKey({
        columnNames: ['agency_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'agencies',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'agency_members',
      new TableForeignKey({
        columnNames: ['customer_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    // Create indexes
    await queryRunner.createIndex(
      'agency_members',
      new TableIndex({
        name: 'IDX_agency_members_agency_id',
        columnNames: ['agency_id'],
      }),
    );

    await queryRunner.createIndex(
      'agency_members',
      new TableIndex({
        name: 'IDX_agency_members_customer_id',
        columnNames: ['customer_id'],
      }),
    );

    await queryRunner.createIndex(
      'agency_members',
      new TableIndex({
        name: 'IDX_agency_members_is_active',
        columnNames: ['is_active'],
      }),
    );

    // Create unique constraint for agency_id + customer_id
    await queryRunner.query(`
      ALTER TABLE agency_members
      ADD CONSTRAINT UQ_agency_members_agency_customer
      UNIQUE (agency_id, customer_id);
    `);

    // Note: We're NOT removing the old agency fields from customers table yet
    // This will be done in a separate migration to allow for data migration if needed
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    const agencyMembersTable = await queryRunner.getTable('agency_members');
    if (agencyMembersTable) {
      const foreignKeys = agencyMembersTable.foreignKeys;
      for (const fk of foreignKeys) {
        await queryRunner.dropForeignKey('agency_members', fk);
      }
    }

    // Drop tables
    await queryRunner.dropTable('agency_members', true);
    await queryRunner.dropTable('agencies', true);
  }
}

