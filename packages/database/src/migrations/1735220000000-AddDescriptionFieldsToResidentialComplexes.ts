import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddDescriptionFieldsToResidentialComplexes1735220000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add developer description fields (3 languages)
    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'developer_description',
        type: 'text',
        isNullable: true,
        comment: 'Developer company description (English)',
      })
    );

    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'developer_description_az',
        type: 'text',
        isNullable: true,
        comment: 'Developer company description (Azerbaijani)',
      })
    );

    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'developer_description_ru',
        type: 'text',
        isNullable: true,
        comment: 'Developer company description (Russian)',
      })
    );

    // Add location description fields (3 languages)
    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'location_description',
        type: 'text',
        isNullable: true,
        comment: 'Location area description (English)',
      })
    );

    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'location_description_az',
        type: 'text',
        isNullable: true,
        comment: 'Location area description (Azerbaijani)',
      })
    );

    await queryRunner.addColumn(
      'residential_complexes',
      new TableColumn({
        name: 'location_description_ru',
        type: 'text',
        isNullable: true,
        comment: 'Location area description (Russian)',
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove all added columns
    await queryRunner.dropColumn('residential_complexes', 'developer_description');
    await queryRunner.dropColumn('residential_complexes', 'developer_description_az');
    await queryRunner.dropColumn('residential_complexes', 'developer_description_ru');
    await queryRunner.dropColumn('residential_complexes', 'location_description');
    await queryRunner.dropColumn('residential_complexes', 'location_description_az');
    await queryRunner.dropColumn('residential_complexes', 'location_description_ru');
  }
}
