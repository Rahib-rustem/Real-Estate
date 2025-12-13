import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixNesimiTownships1734140000000 implements MigrationInterface {
  name = 'FixNesimiTownships1734140000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Nəsimi district
      const nesimiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nəsimi' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nesimiDistrict.length > 0) {
        const nesimiId = nesimiDistrict[0].id;

        // Delete all incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1`,
          [nesimiId],
        );

        // Insert correct townships for Nəsimi
        const nesimiTownships = [
          { name: '1-ci mikrorayon', latitude: 40.4100, longitude: 49.8700 },
          { name: '2-ci mikrorayon', latitude: 40.4120, longitude: 49.8720 },
          { name: '3-ci mikrorayon', latitude: 40.4140, longitude: 49.8740 },
          { name: '4-ci mikrorayon', latitude: 40.4160, longitude: 49.8760 },
          { name: '5-ci mikrorayon', latitude: 40.4180, longitude: 49.8780 },
          { name: 'Kubinka', latitude: 40.4200, longitude: 49.8800 },
        ];

        for (const township of nesimiTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, nesimiId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [nesimiId, township.name, township.latitude, township.longitude],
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

      // Get Nəsimi district
      const nesimiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nəsimi' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nesimiDistrict.length > 0) {
        const nesimiId = nesimiDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('1-ci mikrorayon', '2-ci mikrorayon', '3-ci mikrorayon', '4-ci mikrorayon', '5-ci mikrorayon', 'Kubinka')`,
          [nesimiId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'İnşaatçılar prospekti', latitude: 40.4100, longitude: 49.8700 },
          { name: 'Azadlıq prospekti', latitude: 40.4080, longitude: 49.8650 },
          { name: 'Füzuli prospekti', latitude: 40.4070, longitude: 49.8640 },
          { name: '28 May', latitude: 40.4090, longitude: 49.8680 },
          { name: 'Nəsimi', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [nesimiId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

