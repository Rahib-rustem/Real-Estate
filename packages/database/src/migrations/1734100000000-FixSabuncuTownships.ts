import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSabuncuTownships1734100000000 implements MigrationInterface {
  name = 'FixSabuncuTownships1734100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Sabunçu district
      const sabuncuDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Sabunçu' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (sabuncuDistrict.length > 0) {
        const sabuncuId = sabuncuDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Sabunçu prospekti', 'Bakıxanov', 'Mərdəkan', 'Bilgəh', 'Buzovna', 'Məşədiabad', 'Sabunçu')`,
          [sabuncuId],
        );

        // Insert correct townships for Sabunçu
        const sabuncuTownships = [
          { name: 'Albalılıq', latitude: 40.4500, longitude: 49.9500 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Balaxanı', latitude: 40.4600, longitude: 49.9200 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Kürdəxanı', latitude: 40.4700, longitude: 49.9800 },
          { name: 'Maştağa', latitude: 40.4800, longitude: 50.0000 },
          { name: 'Nardaran', latitude: 40.5550, longitude: 50.0050 },
          { name: 'Pirşağı', latitude: 40.4900, longitude: 50.0100 },
          { name: 'Ramana', latitude: 40.4450, longitude: 49.9800 },
          { name: 'Sabunçu', latitude: 40.4425, longitude: 49.9481 },
          { name: 'Savalan', latitude: 40.4350, longitude: 49.9400 },
          { name: 'Sea Breeze', latitude: 40.5000, longitude: 50.0200 },
          { name: 'Yeni Balaxanı', latitude: 40.4650, longitude: 49.9250 },
          { name: 'Yeni Ramana', latitude: 40.4480, longitude: 49.9820 },
          { name: 'Zabrat', latitude: 40.4750, longitude: 49.9900 },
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
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Sabunçu district
      const sabuncuDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Sabunçu' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (sabuncuDistrict.length > 0) {
        const sabuncuId = sabuncuDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Albalılıq', 'Bakıxanov', 'Balaxanı', 'Bilgəh', 'Kürdəxanı', 'Maştağa', 'Nardaran', 'Pirşağı', 'Ramana', 'Sabunçu', 'Savalan', 'Sea Breeze', 'Yeni Balaxanı', 'Yeni Ramana', 'Zabrat')`,
          [sabuncuId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Sabunçu prospekti', latitude: 40.4425, longitude: 49.9481 },
          { name: 'Bakıxanov', latitude: 40.4150, longitude: 49.8700 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Bilgəh', latitude: 40.4560, longitude: 50.0680 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Məşədiabad', latitude: 40.4200, longitude: 49.8750 },
          { name: 'Sabunçu', latitude: 40.4425, longitude: 49.9481 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [sabuncuId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

