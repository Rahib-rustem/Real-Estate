import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSuraxaniTownships1734090000000 implements MigrationInterface {
  name = 'FixSuraxaniTownships1734090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Suraxanı district
      const suraxaniDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Suraxanı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (suraxaniDistrict.length > 0) {
        const suraxaniId = suraxaniDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Suraxanı prospekti', 'Bakıxanov', 'Mərdəkan', 'Bilgəh', 'Buzovna', 'Suraxanı')`,
          [suraxaniId],
        );

        // Insert correct townships for Suraxanı
        const suraxaniTownships = [
          { name: 'Bahar', latitude: 40.4200, longitude: 49.8500 },
          { name: 'Bülbülə', latitude: 40.4150, longitude: 49.8450 },
          { name: 'Dədə Qorqud', latitude: 40.4100, longitude: 49.8400 },
          { name: 'Əmircan', latitude: 40.4050, longitude: 49.8350 },
          { name: 'Günəşli', latitude: 40.4000, longitude: 49.8300 },
          { name: 'Hövsan', latitude: 40.3950, longitude: 49.8250 },
          { name: 'Qaraçuxur', latitude: 40.3900, longitude: 49.8200 },
          { name: 'Massiv A', latitude: 40.3850, longitude: 49.8150 },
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
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Suraxanı district
      const suraxaniDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Suraxanı' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (suraxaniDistrict.length > 0) {
        const suraxaniId = suraxaniDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Bahar', 'Bülbülə', 'Dədə Qorqud', 'Əmircan', 'Günəşli', 'Hövsan', 'Qaraçuxur', 'Massiv A')`,
          [suraxaniId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Suraxanı prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Suraxanı', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [suraxaniId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

