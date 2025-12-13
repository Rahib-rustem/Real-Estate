import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMissingBakuDistricts1734060000000 implements MigrationInterface {
  name = 'AddMissingBakuDistricts1734060000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Add missing districts: Xəzər and Qaradağ
      const missingDistricts = [
        { name: 'Xəzər', latitude: 40.4300, longitude: 50.0000 },
        { name: 'Qaradağ', latitude: 40.3500, longitude: 49.8000 },
      ];

      for (const district of missingDistricts) {
        const existing = await queryRunner.query(
          `SELECT id FROM "districts" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [district.name, bakuId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "districts" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [bakuId, district.name, district.latitude, district.longitude],
          );
        }
      }

      // Add townships for Xəzər district
      const xezarDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xəzər' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (xezarDistrict.length > 0) {
        const xezarId = xezarDistrict[0].id;
        const xezarTownships = [
          { name: 'Xəzər', latitude: 40.4300, longitude: 50.0000 },
          { name: 'Mərkəz', latitude: 40.4300, longitude: 50.0000 },
        ];

        for (const township of xezarTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, xezarId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [xezarId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }

      // Add townships for Qaradağ district
      const garadagDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Qaradağ' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (garadagDistrict.length > 0) {
        const garadagId = garadagDistrict[0].id;
        const garadagTownships = [
          { name: 'Qaradağ', latitude: 40.3500, longitude: 49.8000 },
          { name: 'Mərkəz', latitude: 40.3500, longitude: 49.8000 },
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

      // Remove townships for Xəzər and Qaradağ
      await queryRunner.query(`
        DELETE FROM "townships" 
        WHERE district_id IN (
          SELECT id FROM "districts" WHERE name IN ('Xəzər', 'Qaradağ') AND city_id = $1
        )
      `, [bakuId]);

      // Remove Xəzər and Qaradağ districts
      await queryRunner.query(`
        DELETE FROM "districts" 
        WHERE name IN ('Xəzər', 'Qaradağ') AND city_id = $1
      `, [bakuId]);
    }
  }
}

