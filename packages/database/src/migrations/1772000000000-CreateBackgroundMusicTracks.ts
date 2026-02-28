import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBackgroundMusicTracks1772000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "music_category_enum" AS ENUM ('JAZZ', 'CLASSICAL', 'AMBIENT', 'POP', 'ELECTRONIC', 'OTHER');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "background_music_tracks" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" varchar(255) NOT NULL,
        "category" "music_category_enum" NOT NULL DEFAULT 'OTHER',
        "file_key" varchar(500) NOT NULL,
        "file_url" varchar(1000) NOT NULL,
        "duration_seconds" float,
        "file_size_bytes" int,
        "is_active" boolean NOT NULL DEFAULT true,
        "sort_order" int NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_background_music_tracks" PRIMARY KEY ("id")
      )
    `);

    // Create index for active tracks sorted by order
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_bgm_active_sort" ON "background_music_tracks" ("is_active", "sort_order")
    `);

    // Seed existing archive.org tracks so the system works immediately
    await queryRunner.query(`
      INSERT INTO "background_music_tracks" ("name", "category", "file_key", "file_url", "is_active", "sort_order")
      VALUES
        ('Jazz Swing', 'JAZZ', 'external/jazz-swing', 'https://archive.org/download/Free_20s_Jazz_Collection/Parham-Washboard_Wiggles_11KHz.mp3', true, 1),
        ('Classic Jazz', 'JAZZ', 'external/classic-jazz', 'https://archive.org/download/Free_20s_Jazz_Collection/Armstrong-Muggles_11KHz.mp3', true, 2),
        ('Blues Melody', 'JAZZ', 'external/blues-melody', 'https://archive.org/download/Free_20s_Jazz_Collection/Beiderbecke-Singin_The_Blues_11KHz.mp3', true, 3),
        ('Chopin Nocturne', 'CLASSICAL', 'external/chopin-nocturne', 'https://archive.org/download/MusOpen-Chopin/Chopin_-_Nocturne_op.9_No.2.mp3', true, 4),
        ('Chopin Vals', 'CLASSICAL', 'external/chopin-vals', 'https://archive.org/download/MusOpen-Chopin/Chopin_-_Waltz_in_C-sharp_minor_Op_64_No_2.mp3', true, 5),
        ('Satie Gymnopedie', 'CLASSICAL', 'external/satie-gymnopedie', 'https://archive.org/download/ErikSatieGymnworkedies/Erik_Satie_-_Gymnop_die_No._1.mp3', true, 6),
        ('Debussy Ay Işığı', 'CLASSICAL', 'external/debussy-clair', 'https://archive.org/download/DebussyClairDeLune/Debussy_-_Clair_de_Lune.mp3', true, 7),
        ('Sərbəst Melodik', 'AMBIENT', 'external/carefree', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Carefree.mp3', true, 8),
        ('Sakit Sirr', 'AMBIENT', 'external/comfortable-mystery', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Comfortable_Mystery.mp3', true, 9),
        ('Xəyal Mədəniyyəti', 'AMBIENT', 'external/dream-culture', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Dream_Culture.mp3', true, 10),
        ('Lələk Vals', 'AMBIENT', 'external/feather-waltz', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Feather_Waltz.mp3', true, 11),
        ('Donmuş Ulduz', 'AMBIENT', 'external/frozen-star', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Frozen_Star.mp3', true, 12),
        ('Bağ Musiqisi', 'AMBIENT', 'external/garden-music', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Garden_Music.mp3', true, 13),
        ('Gizli Keçmiş', 'AMBIENT', 'external/hidden-past', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Hidden_Past.mp3', true, 14),
        ('Moderato Təsir', 'AMBIENT', 'external/impact-moderato', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Impact_Moderato.mp3', true, 15),
        ('Rahat Gitara', 'AMBIENT', 'external/laid-back-guitars', 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Laid_Back_Guitars.mp3', true, 16)
      ON CONFLICT DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "background_music_tracks"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "music_category_enum"`);
  }
}
