import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixGaradagTownships1734120000000 implements MigrationInterface {
  name = 'FixGaradagTownships1734120000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Qaradağ district
      const garadagDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Qaradağ' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (garadagDistrict.length > 0) {
        const garadagId = garadagDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Qaradağ', 'Mərkəz')`,
          [garadagId],
        );

        // Insert correct townships for Qaradağ
        const garadagTownships = [
          { name: 'Ələt', latitude: 40.3400, longitude: 49.7800 },
          { name: 'Qızıldaş', latitude: 40.3300, longitude: 49.7700 },
          { name: 'Qobustan', latitude: 40.3200, longitude: 49.7600 },
          { name: 'Lökbatan', latitude: 40.3100, longitude: 49.7500 },
          { name: 'Müşfiqabad', latitude: 40.3000, longitude: 49.7400 },
          { name: 'Puta', latitude: 40.2900, longitude: 49.7300 },
          { name: 'Sahil', latitude: 40.2800, longitude: 49.7200 },
          { name: 'Səngəçal', latitude: 40.2700, longitude: 49.7100 },
          { name: 'Şubanı', latitude: 40.2600, longitude: 49.7000 },
        ];

        for (const township of garadagTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, garadagId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [garadagId, township.name, township.latitude, township.longitude],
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

      // Get Qaradağ district
      const garadagDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Qaradağ' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (garadagDistrict.length > 0) {
        const garadagId = garadagDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Ələt', 'Qızıldaş', 'Qobustan', 'Lökbatan', 'Müşfiqabad', 'Puta', 'Sahil', 'Səngəçal', 'Şubanı')`,
          [garadagId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Qaradağ', latitude: 40.3500, longitude: 49.8000 },
          { name: 'Mərkəz', latitude: 40.3500, longitude: 49.8000 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [garadagId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

