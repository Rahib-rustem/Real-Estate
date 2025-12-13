import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixNizamiTownships1734150000000 implements MigrationInterface {
  name = 'FixNizamiTownships1734150000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Nizami district
      const nizamiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nizami' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nizamiDistrict.length > 0) {
        const nizamiId = nizamiDistrict[0].id;

        // Delete all incorrect townships (keep only 8-ci kilometr and Keşlə if they exist)
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name NOT IN ('8-ci kilometr', 'Keşlə')`,
          [nizamiId],
        );

        // Insert correct townships for Nizami (only if they don't exist)
        const nizamiTownships = [
          { name: '8-ci kilometr', latitude: 40.4107, longitude: 49.9385 },
          { name: 'Keşlə', latitude: 40.3948, longitude: 49.8941 },
        ];

        for (const township of nizamiTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, nizamiId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [nizamiId, township.name, township.latitude, township.longitude],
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

      // Get Nizami district
      const nizamiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nizami' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (nizamiDistrict.length > 0) {
        const nizamiId = nizamiDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('8-ci kilometr', 'Keşlə')`,
          [nizamiId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Koroğlu', latitude: 40.4050, longitude: 49.8600 },
          { name: 'Səbail', latitude: 40.3950, longitude: 49.8800 },
          { name: 'İçərişəhər', latitude: 40.3660, longitude: 49.8370 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [nizamiId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

