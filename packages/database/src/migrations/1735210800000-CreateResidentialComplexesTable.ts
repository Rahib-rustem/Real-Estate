import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateResidentialComplexesTable1735210800000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'residential_complexes',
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
            name: 'name_az',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'name_ru',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'description_az',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'description_ru',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'developer_name',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'logo_url',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'cover_image_url',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'images',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'city',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'district',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'address',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'lat',
            type: 'decimal',
            precision: 10,
            scale: 8,
            isNullable: true,
          },
          {
            name: 'lng',
            type: 'decimal',
            precision: 11,
            scale: 8,
            isNullable: true,
          },
          {
            name: 'total_buildings',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'total_apartments',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'completion_year',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'status',
            type: 'varchar',
            length: '50',
            default: "'active'",
          },
          {
            name: 'amenities',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'features',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'price_range_min',
            type: 'decimal',
            precision: 12,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'price_range_max',
            type: 'decimal',
            precision: 12,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'view_count',
            type: 'int',
            default: 0,
          },
          {
            name: 'listing_count',
            type: 'int',
            default: 0,
          },
          {
            name: 'is_featured',
            type: 'boolean',
            default: false,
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

    // Create indexes
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_name ON residential_complexes(name)`);
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_city ON residential_complexes(city)`);
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_district ON residential_complexes(district)`);
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_status ON residential_complexes(status)`);
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_listing_count ON residential_complexes(listing_count)`);
    await queryRunner.query(`CREATE INDEX idx_residential_complexes_is_featured ON residential_complexes(is_featured)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_is_featured`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_listing_count`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_status`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_district`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_city`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_residential_complexes_name`);
    await queryRunner.dropTable('residential_complexes');
  }
}
