import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCitiesDistrictsTownships1734000000000 implements MigrationInterface {
  name = 'CreateCitiesDistrictsTownships1734000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create cities table
    await queryRunner.query(`
      CREATE TABLE "cities" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_cities_name" ON "cities" ("name");
    `);

    // Create districts table
    await queryRunner.query(`
      CREATE TABLE "districts" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "city_id" uuid NOT NULL,
        "name" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7),
        FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_districts_city_id" ON "districts" ("city_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_districts_name" ON "districts" ("name");
    `);

    // Create townships table
    await queryRunner.query(`
      CREATE TABLE "townships" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "city_id" uuid,
        "district_id" uuid,
        "name" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7),
        FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE CASCADE,
        FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE CASCADE
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_townships_city_id" ON "townships" ("city_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_townships_district_id" ON "townships" ("district_id");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_townships_name" ON "townships" ("name");
    `);

    // Insert all Azerbaijan cities
    const cities = [
      { name: 'Bakı', latitude: 40.4093, longitude: 49.8671 },
      { name: 'Gəncə', latitude: 40.6828, longitude: 46.3606 },
      { name: 'Sumqayıt', latitude: 40.5897, longitude: 49.6681 },
      { name: 'Mingəçevir', latitude: 40.7700, longitude: 47.0486 },
      { name: 'Lənkəran', latitude: 38.7543, longitude: 48.8510 },
      { name: 'Şirvan', latitude: 39.9378, longitude: 48.9290 },
      { name: 'Naxçıvan', latitude: 39.2089, longitude: 45.4122 },
      { name: 'Şəki', latitude: 41.1919, longitude: 47.1706 },
      { name: 'Yevlax', latitude: 40.6172, longitude: 47.1500 },
      { name: 'Xankəndi', latitude: 39.8153, longitude: 46.7519 },
      { name: 'Bərdə', latitude: 40.3758, longitude: 47.1264 },
      { name: 'Şəmkir', latitude: 40.8297, longitude: 46.0189 },
      { name: 'Şuşa', latitude: 39.7600, longitude: 46.7500 },
      { name: 'Qazax', latitude: 41.0933, longitude: 45.3661 },
      { name: 'Ağcabədi', latitude: 40.0500, longitude: 47.4500 },
      { name: 'Quba', latitude: 41.3614, longitude: 48.5133 },
      { name: 'Zaqatala', latitude: 41.6333, longitude: 46.6500 },
      { name: 'Qusar', latitude: 41.4264, longitude: 48.4356 },
      { name: 'İsmayıllı', latitude: 40.7847, longitude: 48.1514 },
      { name: 'Ağdaş', latitude: 40.6500, longitude: 47.4833 },
      { name: 'Salyan', latitude: 39.5958, longitude: 48.9792 },
      { name: 'Şamaxı', latitude: 40.6314, longitude: 48.6414 },
      { name: 'Ağsu', latitude: 40.5700, longitude: 48.4000 },
      { name: 'Göyçay', latitude: 40.6531, longitude: 47.7406 },
      { name: 'Ucar', latitude: 40.5192, longitude: 47.6542 },
      { name: 'Kürdəmir', latitude: 40.3417, longitude: 48.1606 },
      { name: 'Ağstafa', latitude: 41.1189, longitude: 45.4539 },
      { name: 'Tərtər', latitude: 40.3450, longitude: 46.9289 },
      { name: 'Beyləqan', latitude: 39.7756, longitude: 47.6186 },
      { name: 'Füzuli', latitude: 39.6000, longitude: 47.1500 },
      { name: 'Xocalı', latitude: 39.9131, longitude: 46.7903 },
      { name: 'Cəbrayıl', latitude: 39.4000, longitude: 47.0167 },
      { name: 'Laçın', latitude: 39.5989, longitude: 46.5500 },
      { name: 'Kəlbəcər', latitude: 40.1064, longitude: 46.0383 },
      { name: 'Zəngilan', latitude: 39.0833, longitude: 46.6500 },
      { name: 'Qubadlı', latitude: 39.3439, longitude: 46.5797 },
      { name: 'Cəlilabad', latitude: 39.2089, longitude: 48.4950 },
      { name: 'Masallı', latitude: 39.0353, longitude: 48.6653 },
      { name: 'Yardımlı', latitude: 38.9081, longitude: 48.2403 },
      { name: 'Lerik', latitude: 38.7750, longitude: 48.4150 },
      { name: 'Astara', latitude: 38.4561, longitude: 48.8750 },
      { name: 'Balakən', latitude: 41.7258, longitude: 46.4083 },
      { name: 'Qax', latitude: 41.4200, longitude: 46.9200 },
      { name: 'Oğuz', latitude: 41.0708, longitude: 47.4653 },
      { name: 'Qəbələ', latitude: 40.9814, longitude: 47.8458 },
      { name: 'Abşeron', latitude: 40.4672, longitude: 49.8194 },
      { name: 'Xızı', latitude: 40.9083, longitude: 49.0750 },
      { name: 'Siyəzən', latitude: 41.0750, longitude: 49.1111 },
      { name: 'Dəvəçi', latitude: 41.1917, longitude: 48.9856 },
      { name: 'Şabran', latitude: 41.2167, longitude: 48.9833 },
      { name: 'Qusar', latitude: 41.4264, longitude: 48.4356 },
      { name: 'Xaçmaz', latitude: 41.4708, longitude: 48.8097 },
    ];

    // Insert cities
    for (const city of cities) {
      await queryRunner.query(
        `INSERT INTO "cities" (name, latitude, longitude) VALUES ($1, $2, $3)`,
        [city.name, city.latitude, city.longitude],
      );
    }

    // Insert Baku districts
    const bakuCity = await queryRunner.query(`SELECT id FROM "cities" WHERE name = 'Bakı' LIMIT 1`);
    if (bakuCity.length > 0) {
      const bakuId = bakuCity[0].id;
      const bakuDistricts = [
        { name: 'Binəqədi', latitude: 40.4764, longitude: 49.8203 },
        { name: 'Abşeron', latitude: 40.4672, longitude: 49.8194 },
        { name: 'Nəsimi', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Nərimanov', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Nizami', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Pirallahı', latitude: 40.4700, longitude: 50.3200 },
        { name: 'Sabunçu', latitude: 40.4425, longitude: 49.9481 },
        { name: 'Səbail', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Suraxanı', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Xətai', latitude: 40.4093, longitude: 49.8671 },
        { name: 'Yasamal', latitude: 40.4093, longitude: 49.8671 },
      ];

      for (const district of bakuDistricts) {
        await queryRunner.query(
          `INSERT INTO "districts" (city_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
          [bakuId, district.name, district.latitude, district.longitude],
        );
      }

      // Insert Binəqədi townships
      const bineqediDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Binəqədi' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (bineqediDistrict.length > 0) {
        const bineqediId = bineqediDistrict[0].id;
        const bineqediTownships = [
          { name: '2-ci Alatava', latitude: 40.4031, longitude: 49.7981 },
          { name: '28 May', latitude: 40.4598, longitude: 49.6434 },
          { name: '6-cı mikrorayon', latitude: 40.4201, longitude: 49.8254 },
          { name: '7-ci mikrorayon', latitude: 40.4301, longitude: 49.8531 },
          { name: '8-ci mikrorayon', latitude: 40.4209, longitude: 49.8428 },
          { name: '9-cu mikrorayon', latitude: 40.4279, longitude: 49.8136 },
          { name: 'Biləcəri', latitude: 40.4403, longitude: 49.8057 },
          { name: 'Binəqədi', latitude: 40.4764, longitude: 49.8203 },
          { name: 'Xocəsən', latitude: 40.4080, longitude: 49.7718 },
          { name: 'Xutor', latitude: 40.4129, longitude: 49.8245 },
          { name: 'M.Ə.Rəsulzadə', latitude: 40.4340, longitude: 49.8366 },
          { name: 'Sulutəpə', latitude: 40.4288, longitude: 49.7730 },
        ];

        for (const township of bineqediTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [bineqediId, township.name, township.latitude, township.longitude],
          );
        }
      }

      // Insert Abşeron district townships (as district of Baku)
      const absheronDistrict = await queryRunner.query(
        `SELECT id FROM "districts" WHERE name = 'Abşeron' AND city_id = $1 LIMIT 1`,
        [bakuId],
      );
      if (absheronDistrict.length > 0) {
        const absheronDistrictId = absheronDistrict[0].id;
        const absheronTownships = [
          { name: 'Aşağı Güzdək', latitude: 40.4803, longitude: 49.6653 },
          { name: 'Atyalı', latitude: 40.4398, longitude: 49.6977 },
          { name: 'Ceyranbatan', latitude: 40.5431, longitude: 49.6669 },
          { name: 'Çiçək', latitude: 40.4397, longitude: 49.7547 },
          { name: 'Digah', latitude: 40.4977, longitude: 49.8688 },
          { name: 'Fatmayı', latitude: 40.5293, longitude: 49.8444 },
          { name: 'Görədil', latitude: 40.5551, longitude: 49.8284 },
          { name: 'Güzdək', latitude: 40.3736, longitude: 49.6794 },
          { name: 'Hökməli', latitude: 40.4305, longitude: 49.7330 },
          { name: 'Köhnə Corat', latitude: 40.5750, longitude: 49.7160 },
          { name: 'Qobu', latitude: 40.4064, longitude: 49.7032 },
          { name: 'Masazır', latitude: 40.4863, longitude: 49.7575 },
          { name: 'Mehdiabad', latitude: 40.4977, longitude: 49.8533 },
          { name: 'Məmmədli', latitude: 40.5039, longitude: 49.8991 },
          { name: 'Novxanı', latitude: 40.5331, longitude: 49.7844 },
          { name: 'Pirəkəşkül', latitude: 40.4852, longitude: 49.5959 },
          { name: 'Saray', latitude: 40.5318, longitude: 49.7132 },
          { name: 'Yeni Corat', latitude: 40.5750, longitude: 49.6990 },
          { name: 'Zuğulba', latitude: 40.5290, longitude: 50.0970 },
        ];

        for (const township of absheronTownships) {
          await queryRunner.query(
            `INSERT INTO "townships" (district_id, name, latitude, longitude) VALUES ($1, $2, $3, $4)`,
            [absheronDistrictId, township.name, township.latitude, township.longitude],
          );
        }
      }
    }

  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "townships"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "districts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "cities"`);
  }
}

