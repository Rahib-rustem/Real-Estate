import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAllBakuTownships1734020000000 implements MigrationInterface {
  name = 'AddAllBakuTownships1734020000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Nəsimi district townships
      const nesimiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nəsimi' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (nesimiDistrict.length > 0) {
        const nesimiId = nesimiDistrict[0].id;
        const nesimiTownships = [
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'İnşaatçılar prospekti', latitude: 40.4100, longitude: 49.8700 },
          { name: 'Azadlıq prospekti', latitude: 40.4080, longitude: 49.8650 },
          { name: 'Füzuli prospekti', latitude: 40.4070, longitude: 49.8640 },
          { name: '28 May', latitude: 40.4090, longitude: 49.8680 },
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
          { name: 'Nərimanov prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Məşədiabad', latitude: 40.4200, longitude: 49.8750 },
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

      // Nizami district - add more townships
      const nizamiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nizami' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (nizamiDistrict.length > 0) {
        const nizamiId = nizamiDistrict[0].id;
        const nizamiTownships = [
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Koroğlu', latitude: 40.4050, longitude: 49.8600 },
          { name: 'Səbail', latitude: 40.3950, longitude: 49.8800 },
          { name: 'İçərişəhər', latitude: 40.3660, longitude: 49.8370 },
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

      // Səbail district townships
      const sebailDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Səbail' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (sebailDistrict.length > 0) {
        const sebailId = sebailDistrict[0].id;
        const sebailTownships = [
          { name: 'İçərişəhər', latitude: 40.3660, longitude: 49.8370 },
          { name: 'Sahil', latitude: 40.3700, longitude: 49.8400 },
          { name: 'Boulevard', latitude: 40.3650, longitude: 49.8350 },
          { name: 'Fəvvarələr meydanı', latitude: 40.3680, longitude: 49.8380 },
          { name: 'Neftçilər prospekti', latitude: 40.3720, longitude: 49.8420 },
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
          { name: 'Xətai prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Nəsimi prospekti', latitude: 40.4100, longitude: 49.8700 },
          { name: 'Mərdəkan yolu', latitude: 40.4150, longitude: 49.8750 },
          { name: 'Şəhriyar', latitude: 40.4050, longitude: 49.8600 },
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
          { name: 'Yasamal prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Azadlıq prospekti', latitude: 40.4080, longitude: 49.8650 },
          { name: 'Füzuli prospekti', latitude: 40.4070, longitude: 49.8640 },
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: '28 May', latitude: 40.4090, longitude: 49.8680 },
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
          { name: 'Sabunçu prospekti', latitude: 40.4425, longitude: 49.9481 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Məşədiabad', latitude: 40.4200, longitude: 49.8750 },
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
          { name: 'Suraxanı prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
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
          { name: 'Pirallahı prospekti', latitude: 40.4700, longitude: 50.3200 },
          { name: 'Neft Daşları', latitude: 40.2400, longitude: 50.3700 },
          { name: 'Çilov', latitude: 40.3500, longitude: 50.2500 },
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
      WHERE name IN (
        'Nizami prospekti', 'İnşaatçılar prospekti', 'Azadlıq prospekti', 'Füzuli prospekti',
        'Nərimanov prospekti', 'Bakıxanov', 'Mərdəkan', 'Bilgəh', 'Buzovna', 'Məşədiabad',
        'Koroğlu', 'Səbail', 'İçərişəhər',
        'Sahil', 'Boulevard', 'Fəvvarələr meydanı', 'Neftçilər prospekti',
        'Xətai prospekti', 'Mərdəkan yolu', 'Şəhriyar',
        'Yasamal prospekti',
        'Sabunçu prospekti',
        'Suraxanı prospekti',
        'Pirallahı prospekti', 'Neft Daşları', 'Çilov'
      )
    `);
  }
}

