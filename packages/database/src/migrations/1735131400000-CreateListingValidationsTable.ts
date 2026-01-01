import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateListingValidationsTable1735131400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create listing_validations table
    await queryRunner.createTable(
      new Table({
        name: 'listing_validations',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'listing_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'validation_type',
            type: 'varchar',
            length: '50',
            isNullable: false,
          },
          {
            name: 'is_valid',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'severity',
            type: 'enum',
            enum: ['critical', 'warning', 'info'],
            isNullable: true,
          },
          {
            name: 'errors',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'warnings',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'validated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'listing_validations',
      new TableIndex({
        name: 'IDX_listing_validations_listing_id',
        columnNames: ['listing_id'],
      }),
    );

    await queryRunner.createIndex(
      'listing_validations',
      new TableIndex({
        name: 'IDX_listing_validations_listing_validated',
        columnNames: ['listing_id', 'validated_at'],
      }),
    );

    // Add foreign key
    await queryRunner.createForeignKey(
      'listing_validations',
      new TableForeignKey({
        columnNames: ['listing_id'],
        referencedTableName: 'listings',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('listing_validations');
  }
}
