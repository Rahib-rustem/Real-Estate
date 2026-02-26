/**
 * Background music tracks for video editor "Add music" feature.
 * Music is fetched from these URLs at processing time - no storage on our platform.
 *
 * Source: Internet Archive (archive.org) - free, public domain / CC licensed.
 * Format: https://archive.org/download/IDENTIFIER/FILENAME.mp3
 *
 * To add more: Browse archive.org → search "instrumental" or "background music"
 * → filter mediatype:audio → open item → SHOW ALL → copy MP3 link.
 */

export interface BackgroundMusicTrack {
  url: string;
  name: string;
}

export const BACKGROUND_MUSIC_TRACKS: BackgroundMusicTrack[] = [
  // Jazz & Swing
  {
    url: 'https://archive.org/download/Free_20s_Jazz_Collection/Parham-Washboard_Wiggles_11KHz.mp3',
    name: 'Jazz Swing',
  },
  {
    url: 'https://archive.org/download/Free_20s_Jazz_Collection/Armstrong-Muggles_11KHz.mp3',
    name: 'Classic Jazz',
  },
  {
    url: 'https://archive.org/download/Free_20s_Jazz_Collection/Beiderbecke-Singin_The_Blues_11KHz.mp3',
    name: 'Blues Melody',
  },
  // Classical & Piano
  {
    url: 'https://archive.org/download/MusOpen-Chopin/Chopin_-_Nocturne_op.9_No.2.mp3',
    name: 'Chopin Nocturne',
  },
  {
    url: 'https://archive.org/download/MusOpen-Chopin/Chopin_-_Waltz_in_C-sharp_minor_Op_64_No_2.mp3',
    name: 'Chopin Vals',
  },
  {
    url: 'https://archive.org/download/ErikSatieGymnworkedies/Erik_Satie_-_Gymnop_die_No._1.mp3',
    name: 'Satie Gymnopedie',
  },
  {
    url: 'https://archive.org/download/DebussyClairDeLune/Debussy_-_Clair_de_Lune.mp3',
    name: 'Debussy Ay Işığı',
  },
  // Ambient & Background
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Carefree.mp3',
    name: 'Sərbəst Melodik',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Comfortable_Mystery.mp3',
    name: 'Sakit Sirr',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Dream_Culture.mp3',
    name: 'Xəyal Mədəniyyəti',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Feather_Waltz.mp3',
    name: 'Lələk Vals',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Frozen_Star.mp3',
    name: 'Donmuş Ulduz',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Garden_Music.mp3',
    name: 'Bağ Musiqisi',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Hidden_Past.mp3',
    name: 'Gizli Keçmiş',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Impact_Moderato.mp3',
    name: 'Moderato Təsir',
  },
  {
    url: 'https://archive.org/download/Kevin_MacLeod_-_Royalty_Free_Music/Kevin_MacLeod_-_Laid_Back_Guitars.mp3',
    name: 'Rahat Gitara',
  },
];

export function getRandomBackgroundMusicUrl(): string {
  if (BACKGROUND_MUSIC_TRACKS.length === 0) {
    throw new Error('No background music tracks configured');
  }
  const idx = Math.floor(Math.random() * BACKGROUND_MUSIC_TRACKS.length);
  return BACKGROUND_MUSIC_TRACKS[idx].url;
}

/** Get N random tracks for user to preview and select */
export function getRandomMusicOptions(count = 6): { id: string; url: string; name: string }[] {
  if (BACKGROUND_MUSIC_TRACKS.length === 0) {
    return [];
  }
  const shuffled = [...BACKGROUND_MUSIC_TRACKS].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, BACKGROUND_MUSIC_TRACKS.length));
  return selected.map((track, i) => ({
    id: `track-${i}`,
    url: track.url,
    name: track.name,
  }));
}
