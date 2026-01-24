import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateBusinessApplicationsTable1769300000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "business_application_status_enum" AS ENUM ('pending', 'approved', 'rejected')
    `);
    await queryRunner.query(`
      CREATE TYPE "business_service_type_enum" AS ENUM ('agency', 'residential_complex')
    `);

    await queryRunner.createTable(
      new Table({
        name: 'business_applications',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'name',
            type: 'varchar',
          },
          {
            name: 'mobile_number',
            type: 'varchar',
          },
          {
            name: 'email',
            type: 'varchar',
          },
          {
            name: 'service_type',
            type: 'business_service_type_enum',
          },
          {
            name: 'company_name',
            type: 'varchar',
          },
          {
            name: 'status',
            type: 'business_application_status_enum',
            default: "'pending'",
          },
          {
            name: 'admin_notes',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'reviewed_at',
            type: 'timestamptz',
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
        foreignKeys: [
          {
            columnNames: ['user_id'],
            referencedTableName: 'customers',
            referencedColumnNames: ['id'],
            onDelete: 'SET NULL',
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'business_applications',
      new TableIndex({
        name: 'IDX_business_applications_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      'business_applications',
      new TableIndex({
        name: 'IDX_business_applications_user_id',
        columnNames: ['user_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('business_applications');
    await queryRunner.query(`DROP TYPE "business_application_status_enum"`);
    await queryRunner.query(`DROP TYPE "business_service_type_enum"`);
  }
}
