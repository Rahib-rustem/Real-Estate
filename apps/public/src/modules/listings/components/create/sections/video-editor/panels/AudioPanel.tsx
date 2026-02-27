'use client';

import { useCallback, useRef, useState } from 'react';
import { Button, Switch } from '@/design-system';
import { cn } from '@/design-system/utils';
import { getBackgroundMusicOptions } from '@/shared/libs/api';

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

export function AudioPanel({
  musicUrl, selectedTrackName, muteOriginal, musicVolume,
  onSelectTrack, onClearMusic, onMuteChange, onMusicVolumeChange,
}: AudioPanelProps) {
  const [musicTracks, setMusicTracks] = useState<{ id: string; url: string; name: string }[] | null>(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fetchMusicOptions = useCallback(async () => {
    setMusicLoading(true);
    try {
      const { tracks } = await getBackgroundMusicOptions(6);
      setMusicTracks(tracks);
    } catch {
      setMusicTracks([]);
    } finally {
      setMusicLoading(false);
    }
  }, []);

  const handlePlayPreview = (trackId: string, url: string) => {
    if (playingTrackId === trackId) {
      audioRef.current?.pause();
      setPlayingTrackId(null);
      return;
    }
    setPreviewUrl(url);
    setPlayingTrackId(trackId);
    setTimeout(() => audioRef.current?.play().catch(() => null), 50);
  };

  if (musicUrl) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-gray-800/50 border border-gray-700 p-4">
          <p className="text-xs font-medium text-gray-400 mb-2">Seçilmiş musiqi</p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-gray-200 truncate">{selectedTrackName || 'Musiqi seçildi'}</span>
            <Button type="button" variant="outline" size="sm" onClick={onClearMusic} className="text-xs shrink-0 border-gray-600 text-gray-300 hover:bg-gray-700">
              Sil
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-1">Orijinal səs söndürüləcək</p>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1.5">
              <span>Musiqi səsi</span>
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
        <p className="text-sm font-medium text-gray-200 mb-1">Musiqi əlavə et</p>
        <p className="text-xs text-gray-500 mb-3">Bəzi musiqiləri dinləyin və birini seçin</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={fetchMusicOptions}
          disabled={musicLoading}
          className="text-xs border-gray-600 text-gray-300 hover:bg-gray-700"
        >
          {musicLoading ? 'Yüklənir...' : musicTracks ? 'Yenilə' : 'Musiqi göstər'}
        </Button>
      </div>

      {musicTracks && musicTracks.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto">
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
                  className={cn(
                    'shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                    isPlaying ? 'bg-primary-500/20 text-primary-400' : 'bg-gray-700 hover:bg-gray-600 text-gray-400'
                  )}
                >
                  {isPlaying ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                  ) : (
                    <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  )}
                </button>
                <span className="flex-1 text-xs font-medium text-gray-300 truncate">{track.name}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => { onSelectTrack(track); setPlayingTrackId(null); }} className="text-xs shrink-0 border-gray-600 text-gray-300 hover:bg-gray-700">
                  Seç
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {musicTracks && musicTracks.length === 0 && (
        <p className="text-xs text-amber-400">Musiqi tapılmadı.</p>
      )}

      <Switch
        checked={muteOriginal}
        onChange={onMuteChange}
        label="Orijinal səsi söndür"
        helperText="Musiqi əlavə etməsəniz belə video səssiz oynaya bilər"
      />

      {previewUrl && <audio ref={audioRef} src={previewUrl} className="hidden" onEnded={() => setPlayingTrackId(null)} />}
    </div>
  );
}
