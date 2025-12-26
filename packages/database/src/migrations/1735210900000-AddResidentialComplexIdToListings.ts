import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddResidentialComplexIdToListings1735210900000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add residential_complex_id column to listings table
    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'residential_complex_id',
        type: 'uuid',
        isNullable: true,
      }),
    );

    // Create index
    await queryRunner.query(`CREATE INDEX idx_listings_residential_complex_id ON listings(residential_complex_id)`);

    // Add foreign key constraint
    await queryRunner.createForeignKey(
      'listings',
      new TableForeignKey({
        columnNames: ['residential_complex_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'residential_complexes',
        onDelete: 'SET NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key
    const table = await queryRunner.getTable('listings');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('residential_complex_id') !== -1,
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('listings', foreignKey);
    }

    // Drop index
    await queryRunner.query(`DROP INDEX IF EXISTS idx_listings_residential_complex_id`);

    // Drop column
    await queryRunner.dropColumn('listings', 'residential_complex_id');
  }
}
