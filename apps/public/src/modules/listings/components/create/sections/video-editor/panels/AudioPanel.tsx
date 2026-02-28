'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Switch } from '@/design-system';
import { cn } from '@/design-system/utils';
import { getBackgroundMusicOptions, getBackgroundMusicCategories } from '@/shared/libs/api';

interface AudioPanelProps {
  musicUrl: string | null;
  selectedTrackName: string | null;
  muteOriginal: boolean;
  musicVolume: number;
  onSelectTrack: (track: { id: string; url: string; name: string }) => void;
  onClearMusic: () => void;
  onMuteChange: (muted: boolean) => void;
  onMusicVolumeChange: (volume: number) => void;
}

const CATEGORY_TABS = [
  { value: '', label: 'Hamisi' },
  { value: 'MILLI', label: 'Milli' },
  { value: 'KLASSIK', label: 'Klassik' },
  { value: 'SAKIT', label: 'Sakit' },
  { value: 'ENERJILI', label: 'Enerjili' },
  { value: 'MODERN', label: 'Modern' },
];

function formatDuration(seconds: number | null): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function AudioPanel({
  musicUrl, selectedTrackName, muteOriginal, musicVolume,
  onSelectTrack, onClearMusic, onMuteChange, onMusicVolumeChange,
}: AudioPanelProps) {
  const [musicTracks, setMusicTracks] = useState<{ id: string; url: string; name: string; durationSeconds: number | null; category: string }[] | null>(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('');
  const [randomLoading, setRandomLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initialLoadDone = useRef(false);

  // Create a persistent Audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, []);

  const fetchMusicOptions = useCallback(async (category?: string) => {
    setMusicLoading(true);
    try {
      const { tracks } = await getBackgroundMusicOptions(6, category || undefined);
      setMusicTracks(tracks);
    } catch {
      setMusicTracks([]);
    } finally {
      setMusicLoading(false);
    }
  }, []);

  // Auto-load tracks on mount
  useEffect(() => {
    if (!initialLoadDone.current && !musicUrl) {
      initialLoadDone.current = true;
      fetchMusicOptions();
    }
  }, [fetchMusicOptions, musicUrl]);

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    fetchMusicOptions(category);
  };

  const handleRandomPick = async () => {
    setRandomLoading(true);
    try {
      const { tracks } = await getBackgroundMusicOptions(1);
      if (tracks.length > 0) {
        onSelectTrack(tracks[0]);
      }
    } catch {
      // silent fail
    } finally {
      setRandomLoading(false);
    }
  };

  const handlePlayPreview = (trackId: string, url: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playingTrackId === trackId) {
      audio.pause();
      setPlayingTrackId(null);
      setLoadingTrackId(null);
      return;
    }

    // Stop current playback
    audio.pause();
    setLoadingTrackId(trackId);

    // Set new source and play when ready
    audio.src = url;
    audio.oncanplay = () => {
      setLoadingTrackId(null);
      setPlayingTrackId(trackId);
      audio.play().catch(() => {
        setPlayingTrackId(null);
        setLoadingTrackId(null);
      });
    };
    audio.onerror = () => {
      setPlayingTrackId(null);
      setLoadingTrackId(null);
    };
    audio.onended = () => {
      setPlayingTrackId(null);
    };
    audio.load();
  };

  if (musicUrl) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-gray-800/50 border border-gray-700 p-4">
          <p className="text-xs font-medium text-gray-400 mb-2">Secilmis musiqi</p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-gray-200 truncate">{selectedTrackName || 'Musiqi secildi'}</span>
            <Button type="button" variant="outline" size="sm" onClick={onClearMusic} className="text-xs shrink-0 border-gray-600 text-gray-300 hover:bg-gray-700">
              Sil
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-1">Orijinal ses sondurulecek</p>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1.5">
              <span>Musiqi sesi</span>
              <span className="text-gray-300">{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => onMusicVolumeChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-primary-500"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-gray-200 mb-3">Musiqi elave et</p>

        {/* Random pick button */}
        <button
          type="button"
          onClick={handleRandomPick}
          disabled={randomLoading}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-sm font-medium transition-colors mb-4',
            randomLoading
              ? 'border-gray-600 text-gray-500 cursor-wait'
              : 'border-primary-500/40 text-primary-400 hover:bg-primary-500/10 hover:border-primary-500/60'
          )}
        >
          {randomLoading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" /></svg>
          )}
          {randomLoading ? 'Secilir...' : 'Tesadufi musiqi elave et'}
        </button>

        {/* Category tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 mb-3 scrollbar-hide">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleCategoryChange(tab.value)}
              className={cn(
                'shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                activeCategory === tab.value
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-300'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Track list */}
      {musicLoading ? (
        <div className="flex items-center justify-center py-6">
          <svg className="w-5 h-5 animate-spin text-gray-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
        </div>
      ) : musicTracks && musicTracks.length > 0 ? (
        <div className="space-y-2 max-h-56 overflow-y-auto">
          {musicTracks.map((track) => {
            const isPlaying = playingTrackId === track.id;
            return (
              <div
                key={track.id}
                className={cn(
                  'flex items-center gap-2 rounded-lg border p-2.5 transition-colors',
                  isPlaying ? 'border-primary-500 bg-primary-500/10' : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                )}
              >
                <button
                  type="button"
                  onClick={() => handlePlayPreview(track.id, track.url)}
                  disabled={loadingTrackId === track.id}
                  className={cn(
                    'shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                    isPlaying ? 'bg-primary-500/20 text-primary-400' :
                    loadingTrackId === track.id ? 'bg-gray-700 text-gray-500 animate-pulse' :
                    'bg-gray-700 hover:bg-gray-600 text-gray-400'
                  )}
                >
                  {loadingTrackId === track.id ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  ) : isPlaying ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                  ) : (
                    <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <span className="block text-xs font-medium text-gray-300 truncate">{track.name}</span>
                  {track.durationSeconds ? (
                    <span className="text-[10px] text-gray-500">{formatDuration(track.durationSeconds)}</span>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onSelectTrack(track);
                    setPlayingTrackId(null);
                    if (audioRef.current) audioRef.current.pause();
                  }}
                  className="text-xs shrink-0 border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  Sec
                </Button>
              </div>
            );
          })}
        </div>
      ) : musicTracks && musicTracks.length === 0 ? (
        <p className="text-xs text-amber-400">Bu kateqoriyada musiqi tapilmadi.</p>
      ) : null}

      {/* Refresh button */}
      {musicTracks && musicTracks.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => fetchMusicOptions(activeCategory)}
            disabled={musicLoading}
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" /></svg>
            Yenile
          </button>
        </div>
      )}

      <Switch
        checked={muteOriginal}
        onChange={onMuteChange}
        label="Orijinal sesi sondur"
        helperText="Musiqi elave etmeseniz bele video sessiz oynaya biler"
      />
    </div>
  );
}
