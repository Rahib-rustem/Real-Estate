import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixYasamalTownships1734070000000 implements MigrationInterface {
  name = 'FixYasamalTownships1734070000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Yasamal district
      const yasamalDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Yasamal' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (yasamalDistrict.length > 0) {
        const yasamalId = yasamalDistrict[0].id;

        // Delete incorrect townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Yasamal prospekti', 'Azadlıq prospekti', 'Füzuli prospekti', 'Nizami prospekti', '28 May', 'Yasamal')`,
          [yasamalId],
        );

        // Insert correct townships for Yasamal
        const yasamalTownships = [
          { name: 'Yasamal', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Yeni Yasamal', latitude: 40.4100, longitude: 49.8700 },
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
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get Baku city ID
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;

      // Get Yasamal district
      const yasamalDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Yasamal' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      
      if (yasamalDistrict.length > 0) {
        const yasamalId = yasamalDistrict[0].id;

        // Remove correct townships
        await queryRunner.query(
          `DELETE FROM "townships" WHERE district_id = $1 AND name IN ('Yasamal', 'Yeni Yasamal')`,
          [yasamalId],
        );

        // Restore incorrect townships (for rollback)
        const incorrectTownships = [
          { name: 'Yasamal prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: 'Azadlıq prospekti', latitude: 40.4080, longitude: 49.8650 },
          { name: 'Füzuli prospekti', latitude: 40.4070, longitude: 49.8640 },
          { name: 'Nizami prospekti', latitude: 40.4093, longitude: 49.8671 },
          { name: '28 May', latitude: 40.4090, longitude: 49.8680 },
          { name: 'Yasamal', latitude: 40.4093, longitude: 49.8671 },
        ];

        for (const township of incorrectTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [yasamalId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }
  }
}

