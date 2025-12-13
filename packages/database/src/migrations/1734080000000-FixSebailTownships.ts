import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSebailTownships1734080000000 implements MigrationInterface {
  name = 'FixSebailTownships1734080000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Səbail district
      const sebailDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Səbail' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (sebailDistrict.length > 0) {
        const sebailId = sebailDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('İçərişəhər', 'Sahil', 'Boulevard', 'Fəvvarələr meydanı', 'Neftçilər prospekti', 'Səbail')`,
          [sebailId],
        );

        // Insert correct townships for Səbail
        const sebailTownships = [
          { name: '20-ci sahə', latitude: 40.3700, longitude: 49.8400 },
          { name: 'Badamdar', latitude: 40.3650, longitude: 49.8350 },
          { name: 'Bayıl', latitude: 40.3600, longitude: 49.8300 },
          { name: 'Bibiheybət', latitude: 40.3550, longitude: 49.8250 },
          { name: 'Şıxov', latitude: 40.3500, longitude: 49.8200 },
        ];

        for (const township of sebailTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, sebailId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [sebailId, township.name, township.latitude, township.longitude],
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

      // Get Səbail district
      const sebailDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Səbail' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (sebailDistrict.length > 0) {
        const sebailId = sebailDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('20-ci sahə', 'Badamdar', 'Bayıl', 'Bibiheybət', 'Şıxov')`,
          [sebailId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'İçərişəhər', latitude: 40.3660, longitude: 49.8370 },
          { name: 'Sahil', latitude: 40.3700, longitude: 49.8400 },
          { name: 'Boulevard', latitude: 40.3650, longitude: 49.8350 },
          { name: 'Fəvvarələr meydanı', latitude: 40.3680, longitude: 49.8380 },
          { name: 'Neftçilər prospekti', latitude: 40.3720, longitude: 49.8420 },
          { name: 'Səbail', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [sebailId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

