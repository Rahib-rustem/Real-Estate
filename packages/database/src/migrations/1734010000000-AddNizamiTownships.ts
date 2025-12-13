import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNizamiTownships1734010000000 implements MigrationInterface {
  name = 'AddNizamiTownships1734010000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Insert Nizami district townships
      const nizamiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nizami' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (nizamiDistrict.length > 0) {
        const nizamiId = nizamiDistrict[0].id;
        const nizamiTownships = [
          { name: '8-ci kilometr', latitude: 40.4107, longitude: 49.9385 },
          { name: 'Keşlə', latitude: 40.3948, longitude: 49.8941 },
        ];

        for (const township of nizamiTownships) {
          // Check if township already exists to avoid duplicates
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

      // Add townships for other districts if needed
      // Nəsimi district townships
      const nesimiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nəsimi' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (nesimiDistrict.length > 0) {
        const nesimiId = nesimiDistrict[0].id;
        const nesimiTownships = [
          { name: 'Nəsimi', latitude: 40.4093, longitude: 49.8671 },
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

      // Nərimanov district townships
      const nerimanovDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nərimanov' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (nerimanovDistrict.length > 0) {
        const nerimanovId = nerimanovDistrict[0].id;
        const nerimanovTownships = [
          { name: 'Nərimanov', latitude: 40.4093, longitude: 49.8671 },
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

      // Səbail district townships
      const sebailDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Səbail' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (sebailDistrict.length > 0) {
        const sebailId = sebailDistrict[0].id;
        const sebailTownships = [
          { name: 'Səbail', latitude: 40.4093, longitude: 49.8671 },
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

      // Xətai district townships
      const xetaiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xətai' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (xetaiDistrict.length > 0) {
        const xetaiId = xetaiDistrict[0].id;
        const xetaiTownships = [
          { name: 'Xətai', latitude: 40.4093, longitude: 49.8671 },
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

      // Yasamal district townships
      const yasamalDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Yasamal' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (yasamalDistrict.length > 0) {
        const yasamalId = yasamalDistrict[0].id;
        const yasamalTownships = [
          { name: 'Yasamal', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of yasamalTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, yasamalId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [yasamalId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }

      // Sabunçu district townships
      const sabuncuDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Sabunçu' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (sabuncuDistrict.length > 0) {
        const sabuncuId = sabuncuDistrict[0].id;
        const sabuncuTownships = [
          { name: 'Sabunçu', latitude: 40.4425, longitude: 49.9481 },
        ];

        for (const township of sabuncuTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, sabuncuId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [sabuncuId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }

      // Suraxanı district townships
      const suraxaniDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Suraxanı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (suraxaniDistrict.length > 0) {
        const suraxaniId = suraxaniDistrict[0].id;
        const suraxaniTownships = [
          { name: 'Suraxanı', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of suraxaniTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, suraxaniId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [suraxaniId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }

      // Pirallahı district townships
      const pirallahiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Pirallahı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (pirallahiDistrict.length > 0) {
        const pirallahiId = pirallahiDistrict[0].id;
        const pirallahiTownships = [
          { name: 'Pirallahı', latitude: 40.4700, longitude: 50.3200 },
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
    // Remove townships added by this migration
    await queryRunner.query(`
      DELETE FROM "townships" 
      WHERE name IN ('8-ci kilometr', 'Keşlə', 'Nəsimi', 'Nərimanov', 'Səbail', 'Xətai', 'Yasamal', 'Sabunçu', 'Suraxanı', 'Pirallahı')
    `);
  }
}

