import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixDuplicateQusarAndGenceStructure1734050000000 implements MigrationInterface {
  name = 'FixDuplicateQusarAndGenceStructure1734050000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remove duplicate Qusar city (keep the first one, delete the second)
    const qusarCities = await queryRunner.query(`SELECT id, name FROM "cities" WHERE name = 'Qusar' ORDER BY id`);
    if (qusarCities.length > 1) {
      // Keep the first one, delete the rest
      for (let i = 1; i < qusarCities.length; i++) {
        const duplicateId = qusarCities[i].id;
        // Delete townships associated with duplicate city
        await queryRunner.query(`DELETE FROM "townships" WHERE city_id = $1`, [duplicateId]);
        // Delete the duplicate city
        await queryRunner.query(`DELETE FROM "cities" WHERE id = $1`, [duplicateId]);
      }
    }

    // Fix Gəncə structure - townships should be under districts, not city
    const genceCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Gəncə' LIMIT 1`);
    if (genceCity.length > 0) {
      const genceId = genceCity[0].id;

      // Get Gəncə districts
      const kepazDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Kəpəz' AND city_id = $1 LIMIT 1`,
        [genceId],
      );
      const nizamiDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Nizami' AND city_id = $1 LIMIT 1`,
        [genceId],
      );

      // Delete city-level townships for Gəncə
      await queryRunner.query(`DELETE FROM "townships" WHERE city_id = $1`, [genceId]);

      // Add proper townships under Kəpəz district
      if (kepazDistrict.length > 0) {
        const kepazId = kepazDistrict[0].id;
        const kepazTownships = [
          { name: 'Kəpəz', latitude: 40.6900, longitude: 46.3700 },
          { name: 'Mərkəz', latitude: 40.6828, longitude: 46.3606 },
        ];

        for (const township of kepazTownships) {
          const existing = await queryRunner.query(
            `SELECT id FROM "townships" WHERE name = $1 AND district_id = $2 LIMIT 1`,
            [township.name, kepazId],
          );
          if (existing.length === 0) {
            await queryRunner.query(
              `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
              [kepazId, township.name, township.latitude, township.longitude],
            );
          }
        }
      }

      // Add proper townships under Nizami district
      if (nizamiDistrict.length > 0) {
        const nizamiId = nizamiDistrict[0].id;
        const nizamiTownships = [
          { name: 'Nizami', latitude: 40.6750, longitude: 46.3500 },
          { name: 'Şah İsmayıl Xətai', latitude: 40.6800, longitude: 46.3650 },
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
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // This is a fix migration, rollback would be complex
    // In practice, you'd restore from backup if needed
  }
}

