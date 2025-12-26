import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddBinaFieldsToResidentialComplexes1735220000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add new columns to match bina.az structure
    await queryRunner.addColumns('residential_complexes', [
      new TableColumn({
        name: 'total_floors',
        type: 'int',
        isNullable: true,
      }),
      new TableColumn({
        name: 'elevators_per_block',
        type: 'int',
        isNullable: true,
      }),
      new TableColumn({
        name: 'apartments_per_floor',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
      new TableColumn({
        name: 'apartment_types',
        type: 'jsonb',
        isNullable: true,
      }),
      new TableColumn({
        name: 'finish_type',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
      new TableColumn({
        name: 'financing',
        type: 'jsonb',
        isNullable: true,
      }),
      new TableColumn({
        name: 'contact_email',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
      new TableColumn({
        name: 'contact_phone',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
      new TableColumn({
        name: 'main_office_address',
        type: 'varchar',
        length: '500',
        isNullable: true,
      }),
      new TableColumn({
        name: 'sales_office_address',
        type: 'varchar',
        length: '500',
        isNullable: true,
      }),
      new TableColumn({
        name: 'working_hours',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
      new TableColumn({
        name: 'landmark_nearby',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove the added columns
    await queryRunner.dropColumn('residential_complexes', 'landmark_nearby');
    await queryRunner.dropColumn('residential_complexes', 'working_hours');
    await queryRunner.dropColumn('residential_complexes', 'sales_office_address');
    await queryRunner.dropColumn('residential_complexes', 'main_office_address');
    await queryRunner.dropColumn('residential_complexes', 'contact_phone');
    await queryRunner.dropColumn('residential_complexes', 'contact_email');
    await queryRunner.dropColumn('residential_complexes', 'financing');
    await queryRunner.dropColumn('residential_complexes', 'finish_type');
    await queryRunner.dropColumn('residential_complexes', 'apartment_types');
    await queryRunner.dropColumn('residential_complexes', 'apartments_per_floor');
    await queryRunner.dropColumn('residential_complexes', 'elevators_per_block');
    await queryRunner.dropColumn('residential_complexes', 'total_floors');
  }
}
