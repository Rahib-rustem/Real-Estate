import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixXezerTownships1734110000000 implements MigrationInterface {
  name = 'FixXezerTownships1734110000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Xəzər district
      const xezerDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xəzər' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (xezerDistrict.length > 0) {
        const xezerId = xezerDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Xəzər', 'Mərkəz')`,
          [xezerId],
        );

        // Insert correct townships for Xəzər
        const xezerTownships = [
          { name: 'Binə', latitude: 40.4400, longitude: 50.0100 },
          { name: 'Buzovna', latitude: 40.5180, longitude: 50.1120 },
          { name: 'Dübəndi', latitude: 40.3950, longitude: 50.0050 },
          { name: 'Gürgən', latitude: 40.5000, longitude: 50.1000 },
          { name: 'Qala', latitude: 40.4800, longitude: 50.0500 },
          { name: 'Mərdəkan', latitude: 40.4920, longitude: 50.1420 },
          { name: 'Şağan', latitude: 40.5100, longitude: 50.1200 },
          { name: 'Şimal DRES', latitude: 40.5200, longitude: 50.1300 },
          { name: 'Şüvəlan', latitude: 40.5050, longitude: 50.1100 },
          { name: 'Türkan', latitude: 40.4950, longitude: 50.1050 },
          { name: 'Zirə', latitude: 40.4850, longitude: 50.0600 },
        ];

        for (const township of xezerTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, xezerId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [xezerId, township.name, township.latitude, township.longitude],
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

      // Get Xəzər district
      const xezerDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Xəzər' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (xezerDistrict.length > 0) {
        const xezerId = xezerDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Binə', 'Buzovna', 'Dübəndi', 'Gürgən', 'Qala', 'Mərdəkan', 'Şağan', 'Şimal DRES', 'Şüvəlan', 'Türkan', 'Zirə')`,
          [xezerId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Xəzər', latitude: 40.4300, longitude: 50.0000 },
          { name: 'Mərkəz', latitude: 40.4300, longitude: 50.0000 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [xezerId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

