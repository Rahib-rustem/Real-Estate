import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixPirallahiTownships1734160000000 implements MigrationInterface {
  name = 'FixPirallahiTownships1734160000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Pirallahı district
      const pirallahiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Pirallahı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (pirallahiDistrict.length > 0) {
        const pirallahiId = pirallahiDistrict[0].id;

        // Delete all incorrect townships (keep only Pirallahı and Çilov if they exist)
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name NOT IN ('Pirallahı', 'Çilov')`,
          [pirallahiId],
        );

        // Insert correct townships for Pirallahı (only if they don't exist)
        const pirallahiTownships = [
          { name: 'Pirallahı', latitude: 40.4700, longitude: 50.3200 },
          { name: 'Çilov', latitude: 40.3500, longitude: 50.2500 },
        ];

        for (const township of pirallahiTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, pirallahiId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [pirallahiId, township.name, township.latitude, township.longitude],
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

      // Get Pirallahı district
      const pirallahiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Pirallahı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (pirallahiDistrict.length > 0) {
        const pirallahiId = pirallahiDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Pirallahı', 'Çilov')`,
          [pirallahiId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Pirallahı prospekti', latitude: 40.4700, longitude: 50.3200 },
          { name: 'Neft Daşları', latitude: 40.2400, longitude: 50.3700 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [pirallahiId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

