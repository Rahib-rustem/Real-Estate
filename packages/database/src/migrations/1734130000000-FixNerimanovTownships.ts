import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixNerimanovTownships1734130000000 implements MigrationInterface {
  name = 'FixNerimanovTownships1734130000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Nərimanov district
      const nerimanovDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nərimanov' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nerimanovDistrict.length > 0) {
        const nerimanovId = nerimanovDistrict[0].id;

        // Delete all incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1`,
          [nerimanovId],
        );

        // Insert correct township for Nərimanov
        const nerimanovTownships = [
          { name: 'Böyükşor', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of nerimanovTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, nerimanovId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [nerimanovId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Nərimanov district
      const nerimanovDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nərimanov' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nerimanovDistrict.length > 0) {
        const nerimanovId = nerimanovDistrict[0].id;

        // Remove correct township
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name = 'Böyükşor'`,
          [nerimanovId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Nərimanov prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Məşədiabad', latitude: 40.4200, longitude: 49.8750 },
          { name: 'Nərimanov', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [nerimanovId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

