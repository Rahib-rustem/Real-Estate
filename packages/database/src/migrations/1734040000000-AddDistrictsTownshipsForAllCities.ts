import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDistrictsTownshipsForAllCities1734040000000 implements MigrationInterface {
  name = 'AddDistrictsTownshipsForAllCities1734040000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Gəncə (Ganja) - Second largest city
    const genceCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Gəncə' LIMIT 1`);
    if (genceCity.length > 0) {
      const genceId = genceCity[0].id;
      const genceDistricts = [
        { name: 'Kəpəz', latitude: 40.6828, longitude: 46.3606 },
        { name: 'Nizami', latitude: 40.6828, longitude: 46.3606 },
      ];

      for (const district of genceDistricts) {
        const existing = await queryRunner.query(
          `SELECT id FROM "districts" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [district.name, genceId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "districts" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [genceId, district.name, district.latitude, district.longitude],
          );
        }
      }

      // Gəncə townships (directly under city, no districts)
      const genceTownships = [
        { name: 'Mərkəz', latitude: 40.6828, longitude: 46.3606 },
        { name: 'Kəpəz', latitude: 40.6900, longitude: 46.3700 },
        { name: 'Nizami', latitude: 40.6750, longitude: 46.3500 },
        { name: 'Şah İsmayıl Xətai', latitude: 40.6800, longitude: 46.3650 },
      ];

      for (const township of genceTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, genceId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [genceId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Sumqayıt - Third largest city
    const sumqayitCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Sumqayıt' LIMIT 1`);
    if (sumqayitCity.length > 0) {
      const sumqayitId = sumqayitCity[0].id;
      const sumqayitTownships = [
        { name: 'Mərkəz', latitude: 40.5897, longitude: 49.6681 },
        { name: '28 May', latitude: 40.5950, longitude: 49.6700 },
        { name: 'Həzi Aslanov', latitude: 40.5850, longitude: 49.6650 },
        { name: 'Bakıxanov', latitude: 40.5800, longitude: 49.6600 },
      ];

      for (const township of sumqayitTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, sumqayitId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [sumqayitId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Lənkəran - Important coastal city
    const lenkaranCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Lənkəran' LIMIT 1`);
    if (lenkaranCity.length > 0) {
      const lenkaranId = lenkaranCity[0].id;
      const lenkaranTownships = [
        { name: 'Mərkəz', latitude: 38.7543, longitude: 48.8510 },
        { name: 'Sahil', latitude: 38.7500, longitude: 48.8550 },
        { name: 'Şəhər', latitude: 38.7580, longitude: 48.8480 },
      ];

      for (const township of lenkaranTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, lenkaranId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [lenkaranId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Şəki - Important historical city
    const sekiCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Şəki' LIMIT 1`);
    if (sekiCity.length > 0) {
      const sekiId = sekiCity[0].id;
      const sekiTownships = [
        { name: 'Mərkəz', latitude: 41.1919, longitude: 47.1706 },
        { name: 'Qala', latitude: 41.1950, longitude: 47.1750 },
        { name: 'Yuxarı Baş', latitude: 41.1900, longitude: 47.1650 },
      ];

      for (const township of sekiTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, sekiId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [sekiId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Naxçıvan - Autonomous republic capital
    const naxcivanCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Naxçıvan' LIMIT 1`);
    if (naxcivanCity.length > 0) {
      const naxcivanId = naxcivanCity[0].id;
      const naxcivanTownships = [
        { name: 'Mərkəz', latitude: 39.2089, longitude: 45.4122 },
        { name: 'Şəhər', latitude: 39.2100, longitude: 45.4150 },
      ];

      for (const township of naxcivanTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, naxcivanId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [naxcivanId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Mingəçevir - Important city
    const mingecevirCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Mingəçevir' LIMIT 1`);
    if (mingecevirCity.length > 0) {
      const mingecevirId = mingecevirCity[0].id;
      const mingecevirTownships = [
        { name: 'Mərkəz', latitude: 40.7700, longitude: 47.0486 },
        { name: 'Sahil', latitude: 40.7750, longitude: 47.0500 },
      ];

      for (const township of mingecevirTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, mingecevirId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [mingecevirId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Şirvan
    const shirvanCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Şirvan' LIMIT 1`);
    if (shirvanCity.length > 0) {
      const shirvanId = shirvanCity[0].id;
      const shirvanTownships = [
        { name: 'Mərkəz', latitude: 39.9378, longitude: 48.9290 },
      ];

      for (const township of shirvanTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, shirvanId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [shirvanId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Yevlax
    const yevlaxCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Yevlax' LIMIT 1`);
    if (yevlaxCity.length > 0) {
      const yevlaxId = yevlaxCity[0].id;
      const yevlaxTownships = [
        { name: 'Mərkəz', latitude: 40.6172, longitude: 47.1500 },
      ];

      for (const township of yevlaxTownships) {
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = $1 AND city_id = $2 LIMIT 1`,
          [township.name, yevlaxId],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [yevlaxId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

    // Add Mərkəz (Center) township for all other cities that don't have any townships
    const allCities = await queryRunner.query(`SELECT id, name FROM "cities"`);
    for (const city of allCities) {
      // Check if city already has townships
      const existingTownships = await queryRunner.query(
        `SELECT COUNT(*) as count FROM "townships" WHERE city_id = $1 OR district_id IN (SELECT id FROM "districts" WHERE city_id = $1)`,
        [city.id],
      );

      if (parseInt(existingTownships[0].count) === 0) {
        // Add Mərkəz township for cities without any townships
        const existing = await queryRunner.query(
          `SELECT id FROM "townships" WHERE name = 'Mərkəz' AND city_id = $1 LIMIT 1`,
          [city.id],
        );
        if (existing.length === 0) {
          await queryRunner.query(
            `INSERT INTO "townships" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [city.id, 'Mərkəz', null, null],
          );
        }
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove all townships and districts added by this migration
    await queryRunner.query(`
      DELETE FROM "townships" 
      WHERE name IN ('Mərkəz', 'Kəpəz', 'Nizami', 'Şah İsmayıl Xətai', '28 May', 'Həzi Aslanov', 'Bakıxanov', 'Sahil', 'Şəhər', 'Qala', 'Yuxarı Baş')
      AND city_id IN (SELECT id FROM "cities" WHERE name IN ('Gəncə', 'Sumqayıt', 'Lənkəran', 'Şəki', 'Naxçıvan', 'Mingəçevir', 'Şirvan', 'Yevlax'))
    `);

    await queryRunner.query(`
      DELETE FROM "districts" 
      WHERE name IN ('Kəpəz', 'Nizami')
      AND city_id IN (SELECT id FROM "cities" WHERE name = 'Gəncə')
    `);
  }
}

