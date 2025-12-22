import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddViewCountToListings1734500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'view_count',
        type: 'int',
        default: 0,
        isNullable: false,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('listings', 'view_count');
  }
}

