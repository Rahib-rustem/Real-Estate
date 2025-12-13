import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixXetaiTownships1734030000000 implements MigrationInterface {
  name = 'FixXetaiTownships1734030000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Xətai district
      const xetaiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xətai' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (xetaiDistrict.length > 0) {
        const xetaiId = xetaiDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Xətai prospekti', 'Nəsimi prospekti', 'Mərdəkan yolu', 'Şəhriyar', 'Xətai')`,
          [xetaiId],
        );

        // Insert correct townships for Xətai
        const xetaiTownships = [
          { name: 'Ağ şəhər', latitude: 40.4200, longitude: 49.9200 },
          { name: 'Əhmədli', latitude: 40.4100, longitude: 49.9100 },
          { name: 'Həzi Aslanov', latitude: 40.4150, longitude: 49.9150 },
          { name: 'Köhnə Günəşli', latitude: 40.4050, longitude: 49.9050 },
          { name: 'NZS', latitude: 40.4000, longitude: 49.9000 },
        ];

        for (const township of xetaiTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, xetaiId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [xetaiId, township.name, township.latitude, township.longitude],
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

      // Get Xətai district
      const xetaiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xətai' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (xetaiDistrict.length > 0) {
        const xetaiId = xetaiDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Ağ şəhər', 'Əhmədli', 'Həzi Aslanov', 'Köhnə Günəşli', 'NZS')`,
          [xetaiId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Xətai prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Nəsimi prospekti', latitude: 40.4100, longitude: 49.8700 },
          { name: 'Mərdəkan yolu', latitude: 40.4150, longitude: 49.8750 },
          { name: 'Şəhriyar', latitude: 40.4050, longitude: 49.8600 },
          { name: 'Xətai', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [xetaiId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

