import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMetroStationsAndLandmarks1734200000000 implements MigrationInterface {
  name = 'CreateMetroStationsAndLandmarks1734200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create metro_stations table
    await queryRunner.query(`
      CREATE TABLE "metro_stations" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_metro_stations_name" ON "metro_stations" ("name");
    `);

    // Create landmarks table
    await queryRunner.query(`
      CREATE TABLE "landmarks" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL,
        "latitude" decimal(10,7),
        "longitude" decimal(10,7)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_landmarks_name" ON "landmarks" ("name");
    `);

    // Insert metro stations
    const metroStations = [
      '28 May',
      '8 Noyabr',
      'Avtovağzal',
      'Azadlıq Prospekti',
      'Bakmil',
      'Dərnəgül',
      'Elmlər Akademiyası',
      'Əhmədli',
      'Gənclik',
      'Həzi Aslanov',
      'Xalqlar Dostluğu',
      'Xocəsən',
      'İçəri Şəhər',
      'İnşaatçılar',
      'Koroğlu',
      'Qara Qarayev',
      'Memar Əcəmi',
      'Neftçilər',
      'Nəriman Nərimanov',
      'Nəsimi',
      'Nizami',
      'Sahil',
      'Şah İsmayıl Xətai',
      'Ulduz',
    ];

    for (const name of metroStations) {
      await queryRunner.query(
        `INSERT INTO "metro_stations" ("name") VALUES ($1)`,
        [name],
      );
    }

    // Insert landmarks
    const landmarks = [
      'Abşeron Ticarət Mərkəzi',
      'Ağ şəhər',
      'Axundov bağı',
      'ASAN Xidmət №1',
      'ASAN Xidmət №2',
      'ASAN Xidmət №3',
      'ASAN Xidmət №5',
      'Ayna Sultanova heykəli',
      'Azadlıq meydanı',
      'Azərbaycan Dillər Universiteti',
      'Azərbaycan Dövlət Neft və Sənaye Universiteti',
      'Azərbaycan kinoteatrı',
      'Azərbaycan turizm institutu',
      'Azneft meydanı',
      'Bakı Asiya Universiteti',
      'Bakı Dövlət Universiteti',
      'Bakı Musiqi Akademiyası',
      'Bakı Slavyan Universiteti',
      'Bayıl parkı',
      'Beşmərtəbə',
      'Binə atçılıq mərkəzi',
      'Binə Ticarət Mərkəzi',
      'Cavanşir körpüsü',
      'Circus Sea Breeze',
      'Crescent Bay',
      'Dağüstü parkı',
      'DİM',
      'Dostluq kinoteatrı',
      'Dövlət İdarəçilik Akademiyası',
      'Dövlət Statistika Komitəsi',
      'Elit Ticarət Mərkəzi',
      'Eurohome Biləcəri Ticarət Mərkəzi',
      'Fəvvarələr meydanı',
      'Filarmoniya bağı',
      'Grand Hayat Residence',
      'Heydər Əliyev adına İdman Kompleksi',
      'Hüseyn Cavid parkı',
      'Xaqani bağı',
      'Xaqani Ticarət Mərkəzi',
      'Xalça Muzeyi',
      'İçəri Şəhər',
      'İqtisad Universiteti',
      'İncəsənət və Mədəniyyət Un.',
      'İzmir parkı',
      'Keşlə bazarı',
      'Koala parkı',
      'Qış parkı',
      'Qurtuluş 93 YK',
      'Laçın Ticarət Mərkəzi',
      'Landau Məktəbi (Sea Breeze)',
      'M.Ə.Sabir parkı',
      'M.Hüseynzadə parkı',
      'Melissa Park',
      'Memarlıq və İnşaat Universiteti',
      'Meyvəli Ticarət Mərkəzi',
      'Mərkəzi Nəbatat bağı',
      'Mərkəzi Park',
      'Mərkəzi Univermaq',
      'Milli Konservatoriya',
      'Montin bazarı',
      'Neapol dairəsi',
      'Neftçi bazası',
      'Nəriman Nərimanov parkı',
      'Nərimanov heykəli',
      'Nəsimi bazarı',
      'Nizami kinoteatrı',
      'Park Zorge',
      'Pedaqoji Universiteti',
      'Port Baku',
      'Prezident parkı',
      'Respublika stadionu',
      'Rəssamlıq Akademiyası',
      'Riyad Ticarət Mərkəzi',
      'Rusiya səfirliyi',
      'Sahil bağı',
      'Sea Breeze Event Hall',
      'Sevil Qazıyeva parkı',
      'Sədərək "Elit"',
      'Sədərək xalça bazarı',
      'Sədərək şirniyyat bazarı',
      'Sədərək tekstil bazarı',
      'Sədərək təsərrüfat bazarı',
      'Sədərək Ticarət Mərkəzi',
      'Səməd Vurğun parkı',
      'Sirk',
      'Sovetski',
      'Space TV',
      'Şəfa stadionu',
      'Şəhidlər xiyabanı',
      'Şəlalə parkı',
      'Şərq bazarı',
      'Texniki Universiteti',
      'Təhsil Nazirliyi',
      'Tibb Universiteti',
      'Ukrayna dairəsi',
      'Yasamal bazarı',
      'Zabitlər parkı',
      'Zərifə Əliyeva adına park',
      'Zoopark',
    ];

    for (const name of landmarks) {
      await queryRunner.query(
        `INSERT INTO "landmarks" ("name") VALUES ($1)`,
        [name],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_landmarks_name"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "landmarks"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_metro_stations_name"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "metro_stations"`);
  }
}

