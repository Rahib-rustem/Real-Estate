'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input, RangeSlider, Select, Switch } from '@/design-system';
import { cn } from '@/design-system/utils';
import type { CreateListingFormData, VideoEdits, VideoEffect, VideoTextPosition, VideoTextStyle } from '../../../types';

interface VideoSectionProps {
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
}

const MAX_VIDEO_SIZE_MB = 250;

const effectStyles: Record<VideoEffect, string> = {
  none: 'none',
  cinematic: 'contrast(1.12) saturate(1.15) brightness(0.97)',
  warm: 'sepia(0.2) saturate(1.12) contrast(1.05)',
  cool: 'hue-rotate(185deg) saturate(1.1)',
  bw: 'grayscale(1)',
  vintage: 'sepia(0.35) contrast(0.9) saturate(0.9)',
  vibrant: 'saturate(1.4) contrast(1.12)',
  soft: 'contrast(0.95) brightness(1.05) saturate(1.05)',
};

const textPositionClasses: Record<VideoTextPosition, string> = {
  'top-left': 'top-4 left-4 text-left',
  'top-center': 'top-4 left-1/2 -translate-x-1/2 text-center',
  'top-right': 'top-4 right-4 text-right',
  'center': 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center',
  'bottom-left': 'bottom-4 left-4 text-left',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2 text-center',
  'bottom-right': 'bottom-4 right-4 text-right',
};

const textStyleClasses: Record<VideoTextStyle, string> = {
  title: 'text-2xl md:text-3xl font-semibold tracking-tight',
  subtitle: 'text-lg md:text-xl font-semibold',
  caption: 'text-sm md:text-base font-medium',
};

const defaultEdits: VideoEdits = {
  trimStart: 0,
  trimEnd: 0,
  overlayText: '',
  textPosition: 'bottom-left',
  textStyle: 'subtitle',
  effect: 'none',
  muteOriginal: false,
  music: null,
};

const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export function VideoSection({ formData, setFormData }: VideoSectionProps) {
  const [videoEnabled, setVideoEnabled] = useState(!!formData.video);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [trimRange, setTrimRange] = useState<[number, number]>([
    formData.videoEdits?.trimStart ?? 0,
    formData.videoEdits?.trimEnd ?? 0,
  ]);
  const [sizeWarning, setSizeWarning] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const edits = formData.videoEdits ?? defaultEdits;

  useEffect(() => {
    setVideoEnabled(!!formData.video);
  }, [formData.video]);

  useEffect(() => {
    if (!formData.video) {
      setVideoUrl(null);
      setDuration(0);
      setTrimRange([0, 0]);
      return;
    }

    const url = URL.createObjectURL(formData.video);
    setVideoUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [formData.video]);

  useEffect(() => {
    if (!edits.music) {
      setMusicUrl(null);
      return;
    }

    const url = URL.createObjectURL(edits.music);
    setMusicUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [edits.music]);

  useEffect(() => {
    if (!duration) return;

    setTrimRange((current) => {
      const [start, end] = current;
      const nextEnd = end === 0 || end > duration ? duration : end;
      const nextStart = Math.min(Math.max(0, start), Math.max(0, nextEnd - 0.5));
      return [nextStart, nextEnd];
    });
  }, [duration]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        trimStart: trimRange[0],
        trimEnd: trimRange[1],
      },
    }));
  }, [setFormData, trimRange]);

  const handleVideoToggle = (checked: boolean) => {
    setVideoEnabled(checked);
    if (!checked) {
      setFormData((prev) => ({
        ...prev,
        video: null,
        videoEdits: { ...defaultEdits },
      }));
      setVideoUrl(null);
      setDuration(0);
      setTrimRange([0, 0]);
    }
  };

  const handleVideoSelect = (file: File | null) => {
    if (!file) {
      setFormData((prev) => ({
        ...prev,
        video: null,
        videoEdits: { ...defaultEdits },
      }));
      setVideoUrl(null);
      setDuration(0);
      setTrimRange([0, 0]);
      setSizeWarning(null);
      return;
    }
    const sizeMb = file.size / (1024 * 1024);
    setSizeWarning(sizeMb > MAX_VIDEO_SIZE_MB ? `Video ${sizeMb.toFixed(1)}MB-dir. Tövsiyə: ${MAX_VIDEO_SIZE_MB}MB və ya daha az.` : null);

    setFormData((prev) => ({
      ...prev,
      video: file,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        trimStart: 0,
        trimEnd: 0,
      },
    }));
    setTrimRange([0, 0]);
  };

  const handleMusicSelect = (file: File | null) => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        music: file,
      },
    }));
  };

  const handlePlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < trimRange[0] || video.currentTime > trimRange[1]) {
      video.currentTime = trimRange[0];
    }
    video.volume = volume;
    await video.play();
    setIsPlaying(true);
  };

  const handlePause = () => {
    videoRef.current?.pause();
    setIsPlaying(false);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const audio = audioRef.current;
    if (audio && musicUrl && !audio.paused) {
      const drift = Math.abs(audio.currentTime - video.currentTime);
      if (drift > 0.25) {
        audio.currentTime = video.currentTime;
      }
    }
    if (video.currentTime > trimRange[1]) {
      video.currentTime = trimRange[0];
      video.pause();
      setIsPlaying(false);
    }
    setPlayhead(video.currentTime);
  };

  const handleSeeked = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < trimRange[0]) {
      video.currentTime = trimRange[0];
    }
    if (video.currentTime > trimRange[1]) {
      video.currentTime = trimRange[1];
    }
    setPlayhead(video.currentTime);
  };

  const handleVideoPlayStateChange = (isPlaying: boolean) => {
    const audio = audioRef.current;
    const video = videoRef.current;
    if (!audio || !video || !musicUrl) return;

    audio.currentTime = video.currentTime;
    if (isPlaying) {
      audio.play().catch(() => null);
    } else {
      audio.pause();
    }
  };

  const handleScrub = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(trimRange[0], Math.min(value, trimRange[1] || duration));
    video.currentTime = clamped;
    setPlayhead(clamped);
  };

  const handleStep = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const next = (video.currentTime || 0) + delta;
    handleScrub(next);
  };

  const handleVolumeChange = (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    setVolume(clamped);
    if (videoRef.current) {
      videoRef.current.volume = clamped;
    }
  };

  const toggleMute = () => {
    const next = !edits.muteOriginal;
    setFormData((prev) => ({
      ...prev,
      videoEdits: { ...(prev.videoEdits ?? defaultEdits), muteOriginal: next },
    }));
  };

  const toggleFullscreen = async () => {
    const container = previewRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await container.requestFullscreen();
    }
  };

  const effectPreviewStyle = useMemo(
    () => ({
      filter: effectStyles[edits.effect] || 'none',
    }),
    [edits.effect]
  );

  const previewLabel = formData.video
    ? `${formData.video.name} • ${(formData.video.size / (1024 * 1024)).toFixed(1)}MB`
    : 'Video seçilməyib';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Video (istəyə bağlı)</h3>
          <p className="text-sm text-gray-600 mt-1">
            Qısa, yaxşı işıqlı video elan üçün daha çox baxış gətirir. Bu bölmə optionaldır.
          </p>
        </div>
        <Switch
          checked={videoEnabled}
          onChange={handleVideoToggle}
          label="Videonu əlavə et"
          helperText="İstəsəniz sonra əlavə edə bilərsiniz"
        />
      </div>

      <div className="mt-6 rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 via-white to-gray-50 p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-800">Tövsiyə olunan format</p>
            <p className="text-sm text-gray-600">MP4, 9:16 və ya 16:9, 15-60 saniyə.</p>
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-800">Preview qeydi</p>
            <p className="text-sm text-gray-600">Hazırda edit yalnız preview üçündür. Export/API mərhələsində əlavə olunacaq.</p>
          </div>
        </div>
      </div>

      {!videoEnabled && (
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
          Video əlavə etmək üçün yuxarıdakı switch-i aktiv edin.
        </div>
      )}

      {videoEnabled && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">Video faylı</p>
                  <p className="text-sm text-gray-600 truncate">{previewLabel}</p>
                  {sizeWarning && <p className="text-xs text-amber-600 mt-2">{sizeWarning}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center">
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/mov"
                      className="sr-only"
                      onChange={(e) => handleVideoSelect(e.target.files?.[0] || null)}
                    />
                    <span className="px-3 py-2 rounded-md bg-primary-600 text-white text-xs font-semibold shadow-sm hover:bg-primary-700 transition-colors">
                      Video seç
                    </span>
                  </label>
                  {formData.video && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleVideoSelect(null)}
                      className="px-3 py-2 text-xs"
                    >
                      Sil
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Kəsim (Trim)</p>
                  <p className="text-xs text-gray-500">Ümumi: {formatTime(duration)}</p>
                </div>
                <div className="text-xs text-gray-600">
                  Aralıq: {formatTime(trimRange[0])} – {formatTime(trimRange[1] || duration)}
                </div>
              </div>
              <div className="mt-3">
                <RangeSlider
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={trimRange}
                  onChange={(value) => {
                    setTrimRange(value);
                    if (videoRef.current) {
                      videoRef.current.currentTime = value[0];
                    }
                  }}
                  formatValue={(value) => formatTime(value)}
                  showLabels
                  disabled={!videoUrl || duration === 0}
                  ariaLabel="Video trim range"
                />
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-900 mb-3">Effektlər</p>
              <div className="flex flex-wrap gap-2">
                {([
                  ['none', 'Standart'],
                  ['cinematic', 'Cinematic'],
                  ['warm', 'Warm'],
                  ['cool', 'Cool'],
                  ['bw', 'B&W'],
                  ['vintage', 'Vintage'],
                  ['vibrant', 'Vibrant'],
                  ['soft', 'Soft'],
                ] as Array<[VideoEffect, string]>).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), effect: value },
                      }))
                    }
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200',
                      'active:scale-[0.97]',
                      edits.effect === value
                        ? 'border-primary-600 bg-primary-50 text-primary-700 shadow-sm ring-2 ring-primary-500/20'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                    )}
                    aria-pressed={edits.effect === value}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-900 mb-3">Səs və musiqi</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center">
                  <input
                    type="file"
                    accept="audio/*"
                    className="sr-only"
                    onChange={(e) => handleMusicSelect(e.target.files?.[0] || null)}
                  />
                  <span className="px-3 py-2 rounded-md bg-gray-900 text-white text-xs font-semibold shadow-sm hover:bg-black transition-colors">
                    Musiqi seç
                  </span>
                </label>
                {edits.music && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleMusicSelect(null)}
                    className="px-3 py-2 text-xs"
                  >
                    Sil
                  </Button>
                )}
                <span className="text-xs text-gray-600">
                  {edits.music ? edits.music.name : 'Musiqi əlavə edilməyib'}
                </span>
              </div>
              <div className="mt-3">
                <Switch
                  checked={edits.muteOriginal}
                  onChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      videoEdits: { ...(prev.videoEdits ?? defaultEdits), muteOriginal: checked },
                    }))
                  }
                  label="Orijinal səsi söndür"
                  helperText="Musiqi əlavə edəndə məsləhətdir"
                />
              </div>
              {musicUrl && <audio ref={audioRef} src={musicUrl} className="hidden" />}
            </div>
          </div>

          <div className="lg:sticky lg:top-24 h-fit">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div
                ref={previewRef}
                className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                {videoUrl ? (
                  <>
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      className="h-full w-full object-cover"
                      style={effectPreviewStyle}
                      controls={false}
                      onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                      onTimeUpdate={handleTimeUpdate}
                      onSeeked={handleSeeked}
                      onPlay={() => {
                        setIsPlaying(true);
                        handleVideoPlayStateChange(true);
                      }}
                      onPause={() => {
                        setIsPlaying(false);
                        handleVideoPlayStateChange(false);
                      }}
                      muted={edits.muteOriginal}
                      onVolumeChange={(e) => setVolume(e.currentTarget.volume)}
                    />
                    {edits.overlayText && (
                      <div
                        className={cn(
                          'absolute z-10 max-w-[85%] rounded-lg bg-black/40 px-3 py-2 text-white shadow-lg backdrop-blur-sm',
                          textPositionClasses[edits.textPosition],
                          textStyleClasses[edits.textStyle]
                        )}
                      >
                        {edits.overlayText}
                      </div>
                    )}
                    <div
                      className={cn(
                        'absolute inset-x-0 bottom-0 z-20 transition-opacity duration-200',
                        isHovered || !isPlaying ? 'opacity-100' : 'opacity-0'
                      )}
                    >
                      <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 px-3 pb-0">
                        <input
                          type="range"
                          min={trimRange[0]}
                          max={trimRange[1] || duration || 1}
                          step={0.1}
                          value={Math.min(playhead, trimRange[1] || duration || 1)}
                          onChange={(e) => handleScrub(Number(e.target.value))}
                          disabled={!videoUrl}
                          className="w-full accent-red-500"
                          style={{ transform: 'translateY(20px)' }}
                        />
                        <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-white/80">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={isPlaying ? handlePause : handlePlay}
                              disabled={!videoUrl}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                            >
                              {isPlaying ? (
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                                  <rect x="6" y="5" width="4" height="14" rx="1" />
                                  <rect x="14" y="5" width="4" height="14" rx="1" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                                  <path d="M8 5.14v13.72a1 1 0 001.5.86l10.29-6.86a1 1 0 000-1.72L9.5 4.28A1 1 0 008 5.14z" />
                                </svg>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStep(-5)}
                              disabled={!videoUrl}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                              aria-label="Rewind 5 seconds"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M11 19l-7-7 7-7" />
                                <path d="M4 12h16" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStep(5)}
                              disabled={!videoUrl}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                              aria-label="Forward 5 seconds"
                            >
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M13 5l7 7-7 7" />
                                <path d="M20 12H4" />
                              </svg>
                            </button>
                            <span className="ml-1">{formatTime(playhead)}</span>
                            <span className="text-white/50">/</span>
                            <span>{formatTime(trimRange[1] || duration)}</span>
                          </div>
                          <div className="flex items-center gap-3 text-white/70">
                            <button
                              type="button"
                              onClick={toggleMute}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                              aria-label={edits.muteOriginal ? 'Unmute' : 'Mute'}
                            >
                              {edits.muteOriginal ? (
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M9 9l6 6" />
                                  <path d="M15 9l-6 6" />
                                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                                  <path d="M15 9a5 5 0 010 6" />
                                  <path d="M18 6a9 9 0 010 12" />
                                </svg>
                              )}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={volume}
                              onChange={(e) => handleVolumeChange(Number(e.target.value))}
                              disabled={edits.muteOriginal}
                              className="w-20 accent-white"
                            />
                            <span className="text-white/50">
                              Kəsim: {formatTime(trimRange[0])} – {formatTime(trimRange[1] || duration)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className={cn(
                        'absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-opacity',
                        isHovered || !isPlaying ? 'opacity-100' : 'opacity-0'
                      )}
                      aria-label="Fullscreen"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9V3h6" />
                        <path d="M21 9V3h-6" />
                        <path d="M3 15v6h6" />
                        <path d="M21 15v6h-6" />
                      </svg>
                    </button>
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-white/70">
                    Preview üçün video seçin
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-gray-900 mb-3">Mətn və yerləşmə</p>
              <div className="space-y-3">
                <Input
                  label="Mətn"
                  placeholder="Məsələn: Dəniz mənzərəsi, geniş balkon"
                  size="lg"
                  value={edits.overlayText}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      videoEdits: { ...(prev.videoEdits ?? defaultEdits), overlayText: e.target.value },
                    }))
                  }
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Mətn yeri"
                    value={edits.textPosition}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          textPosition: e.target.value as VideoTextPosition,
                        },
                      }))
                    }
                    options={[
                      { value: 'bottom-left', label: 'Aşağı sol' },
                      { value: 'bottom-center', label: 'Aşağı mərkəz' },
                      { value: 'bottom-right', label: 'Aşağı sağ' },
                      { value: 'center', label: 'Mərkəz' },
                      { value: 'top-left', label: 'Yuxarı sol' },
                      { value: 'top-center', label: 'Yuxarı mərkəz' },
                      { value: 'top-right', label: 'Yuxarı sağ' },
                    ]}
                  />
                  <Select
                    label="Mətn stili"
                    value={edits.textStyle}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          textStyle: e.target.value as VideoTextStyle,
                        },
                      }))
                    }
                    options={[
                      { value: 'title', label: 'Başlıq' },
                      { value: 'subtitle', label: 'Alt başlıq' },
                      { value: 'caption', label: 'Qısa qeyd' },
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
