'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Button, RangeSlider, Switch } from '@/design-system';
import { cn } from '@/design-system/utils';
import type { CreateListingFormData, VideoEdits, VideoEffect, VideoRotation, VideoFlip, VideoAspectRatio, OverlayElement } from '../../../types';
import { useVideoCompression } from '@/shared/hooks/useVideoCompression';
import { getBackgroundMusicOptions } from '@/shared/libs/api';
import { OverlayTools } from './video-editor/OverlayTools';
import { OVERLAY_ICONS } from './video-editor/icons';

interface VideoSectionProps {
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
}

// Collapsible Panel Component
interface CollapsiblePanelProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

function CollapsiblePanel({ title, icon, isOpen, onToggle, children, badge, disabled }: CollapsiblePanelProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        className={cn(
          "w-full flex items-center justify-between p-3 text-left transition-colors",
          disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-50",
          isOpen && "border-b border-gray-100 bg-gray-50/50"
        )}
      >
        <div className="flex items-center gap-2">
          <span className="text-gray-500">{icon}</span>
          <span className="text-sm font-semibold text-gray-900">{title}</span>
          {badge && (
            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-primary-100 text-primary-700 rounded">
              {badge}
            </span>
          )}
        </div>
        <svg
          className={cn(
            "w-4 h-4 text-gray-400 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={cn(
          "grid transition-all duration-200 ease-in-out",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="p-3 pt-2">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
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


const defaultEdits: VideoEdits = {
  trimStart: 0,
  trimEnd: 0,
  overlayText: '',
  textPosition: 'bottom-left',
  textStyle: 'subtitle',
  textColor: 'white',
  effect: 'none',
  muteOriginal: false,
  music: null,
  addMusic: false,
  musicUrl: null,
  musicVolume: 0.8,
  brightness: 0,
  contrast: 1,
  saturation: 1,
  rotate: 0,
  flip: 'none',
  speed: 1,
  aspectRatio: 'original',
};

const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

// Panel types for accordion
type PanelId = 'trim' | 'effects' | 'color' | 'transform' | 'crop' | 'audio' | 'overlay';

// Icons for panels
const PanelIcons = {
  trim: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
    </svg>
  ),
  effects: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
  ),
  color: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  transform: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  crop: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 3v4M3 7h4m10 0h4M7 17v4m10-4v4m4-14v10H7V7h14z" />
    </svg>
  ),
  audio: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
    </svg>
  ),
  overlay: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  ),
};

export function VideoSection({ formData, setFormData }: VideoSectionProps) {
  const [videoEnabled, setVideoEnabled] = useState(!!formData.video);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicTracks, setMusicTracks] = useState<{ id: string; url: string; name: string }[] | null>(null);
  const [musicLoading, setMusicLoading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [selectedTrackName, setSelectedTrackName] = useState<string | null>(null);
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
  const [showCompressionOption, setShowCompressionOption] = useState(false);
  const [compressionSuggestion, setCompressionSuggestion] = useState<string | null>(null);

  // Accordion state - only one panel open at a time
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);

  const {
    compress,
    abort: abortCompression,
    needsCompression,
    isCompressing,
    progress: compressionProgress,
    error: compressionError,
    isSupported: compressionSupported,
  } = useVideoCompression();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<HTMLCanvasElement>(null);
  const fabricInstanceRef = useRef<any>(null);
  const animFrameRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // fabric.js overlay state
  const [fabricReady, setFabricReady] = useState(false);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [drawColor, setDrawColor] = useState('#ffffff');
  const [drawWidth, setDrawWidth] = useState(4);
  const [hasSelection, setHasSelection] = useState(false);
  const [overlayElementCount, setOverlayElementCount] = useState(0);

  const edits = formData.videoEdits ?? defaultEdits;

  // Check if any edits have been made (for badges)
  const hasEffectEdit = edits.effect !== 'none';
  const hasColorEdit = edits.brightness !== 0 || edits.contrast !== 1 || edits.saturation !== 1;
  const hasTransformEdit = edits.rotate !== 0 || edits.flip !== 'none' || edits.speed !== 1 || edits.aspectRatio !== 'original';
  const hasCropEdit = !!(edits.crop && (edits.crop.width !== 100 || edits.crop.height !== 100 || edits.crop.x !== 0 || edits.crop.y !== 0));
  const hasAudioEdit = edits.muteOriginal || edits.music !== null || edits.addMusic || !!edits.musicUrl;
  const hasTextEdit = edits.overlayText !== '';
  const hasOverlayEdit = (edits.overlayElements?.length ?? 0) > 0 || hasTextEdit;

  const togglePanel = (panel: PanelId) => {
    setOpenPanel(prev => prev === panel ? null : panel);
  };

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
      if (!edits.musicUrl) setMusicUrl(null);
      return;
    }

    const url = URL.createObjectURL(edits.music);
    setMusicUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [edits.music]);

  useEffect(() => {
    if (edits.musicUrl && !edits.music) {
      setMusicUrl(edits.musicUrl);
    }
  }, [edits.musicUrl, edits.music]);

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
      setOpenPanel(null);
    }
  };

  const handleVideoSelect = useCallback(async (file: File | null) => {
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
      setShowCompressionOption(false);
      setCompressionSuggestion(null);
      setOpenPanel(null);
      return;
    }
    const sizeMb = file.size / (1024 * 1024);
    setSizeWarning(sizeMb > MAX_VIDEO_SIZE_MB ? `Video ${sizeMb.toFixed(1)}MB-dir. Tövsiyə: ${MAX_VIDEO_SIZE_MB}MB və ya daha az.` : null);

    if (compressionSupported) {
      const compressionCheck = await needsCompression(file);
      if (compressionCheck.shouldCompress) {
        setShowCompressionOption(true);
        setCompressionSuggestion(compressionCheck.reason || 'Video sıxışdırılması tövsiyə olunur');
      } else {
        setShowCompressionOption(false);
        setCompressionSuggestion(null);
      }
    }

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
  }, [compressionSupported, needsCompression, setFormData]);

  const handleCompressVideo = useCallback(async () => {
    if (!formData.video) return;

    try {
      const result = await compress(formData.video, { quality: 'medium' });
      if (result) {
        const compressedFile = new File(
          [result.blob],
          formData.video.name.replace(/\.[^/.]+$/, '.webm'),
          { type: result.blob.type }
        );

        setFormData((prev) => ({
          ...prev,
          video: compressedFile,
        }));

        setShowCompressionOption(false);
        setCompressionSuggestion(null);
        setSizeWarning(null);

        const compressionRatioPercent = Math.round((1 - result.compressedSize / result.originalSize) * 100);
        setCompressionSuggestion(
          `✅ Video ${compressionRatioPercent}% kiçildildi: ${(result.originalSize / (1024 * 1024)).toFixed(1)}MB → ${(result.compressedSize / (1024 * 1024)).toFixed(1)}MB`
        );
        setTimeout(() => setCompressionSuggestion(null), 5000);
      }
    } catch (err) {
      console.error('Compression failed:', err);
    }
  }, [formData.video, compress, setFormData]);

  const handleMusicSelect = (file: File | null) => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        music: file,
      },
    }));
  };

  const fetchMusicOptions = useCallback(async () => {
    setMusicLoading(true);
    setMusicTracks(null);
    try {
      const { tracks } = await getBackgroundMusicOptions(6);
      setMusicTracks(tracks);
    } catch (err) {
      console.error('Failed to fetch music options:', err);
      setMusicTracks([]);
    } finally {
      setMusicLoading(false);
    }
  }, []);

  const handleSelectMusic = (track: { id: string; url: string; name: string }) => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        musicUrl: track.url,
        muteOriginal: true,
        addMusic: false,
      },
    }));
    setMusicUrl(track.url);
    setSelectedTrackName(track.name);
    setPlayingTrackId(null);
  };

  const handleClearMusic = () => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: {
        ...(prev.videoEdits ?? defaultEdits),
        musicUrl: null,
        muteOriginal: prev.videoEdits?.muteOriginal ?? false,
      },
    }));
    setMusicUrl(null);
    setSelectedTrackName(null);
    setMusicTracks(null);
    setPlayingTrackId(null);
  };

  const handlePlayPreview = (trackId: string, url: string) => {
    if (playingTrackId === trackId) {
      audioRef.current?.pause();
      setPlayingTrackId(null);
      return;
    }
    setMusicUrl(url);
    setPlayingTrackId(trackId);
    setTimeout(() => audioRef.current?.play().catch(() => null), 50);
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

  const handleVideoPlayStateChange = (playing: boolean) => {
    const audio = audioRef.current;
    const video = videoRef.current;
    if (!audio || !video || !musicUrl) return;

    audio.currentTime = video.currentTime;
    if (playing) {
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
    () => {
      const filters: string[] = [];

      if (edits.effect !== 'none') {
        filters.push(effectStyles[edits.effect]);
      }

      if (edits.brightness !== 0) {
        filters.push(`brightness(${1 + edits.brightness})`);
      }
      if (edits.contrast !== 1) {
        filters.push(`contrast(${edits.contrast})`);
      }
      if (edits.saturation !== 1) {
        filters.push(`saturate(${edits.saturation})`);
      }

      return {
        filter: filters.length > 0 ? filters.join(' ') : 'none',
        transform: [
          edits.rotate !== 0 ? `rotate(${edits.rotate}deg)` : '',
          edits.flip === 'horizontal' ? 'scaleX(-1)' : '',
          edits.flip === 'vertical' ? 'scaleY(-1)' : '',
          edits.flip === 'both' ? 'scale(-1, -1)' : '',
        ].filter(Boolean).join(' ') || undefined,
      };
    },
    [edits.effect, edits.brightness, edits.contrast, edits.saturation, edits.rotate, edits.flip]
  );

  // Max canvas resolution to avoid rendering 4K frames
  const MAX_CANVAS_WIDTH = 1280;

  // Aspect ratio numeric values for canvas letterbox/pillarbox
  const aspectRatioValues: Record<VideoAspectRatio, number | null> = useMemo(() => ({
    '16:9': 16 / 9,
    '9:16': 9 / 16,
    '4:3': 4 / 3,
    '1:1': 1,
    'original': null,
  }), []);

  // Sync video playback rate with speed edit
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = edits.speed;
  }, [edits.speed]);

  // Canvas rendering loop: draws video frame + effects + text overlay
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = () => {
      // Allow rendering when video has at least current frame data (readyState >= 2)
      if (video.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) {
        animFrameRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      // Source region (crop)
      let sx = 0, sy = 0, sw = vw, sh = vh;
      if (edits.crop && (edits.crop.width !== 100 || edits.crop.height !== 100 || edits.crop.x !== 0 || edits.crop.y !== 0)) {
        sx = Math.round(vw * edits.crop.x / 100);
        sy = Math.round(vh * edits.crop.y / 100);
        sw = Math.round(vw * edits.crop.width / 100);
        sh = Math.round(vh * edits.crop.height / 100);
      }

      // Cap canvas resolution for performance (max 1280px wide)
      let canvasW = sw;
      let canvasH = sh;
      if (canvasW > MAX_CANVAS_WIDTH) {
        const scale = MAX_CANVAS_WIDTH / canvasW;
        canvasW = MAX_CANVAS_WIDTH;
        canvasH = Math.round(canvasH * scale);
      }

      // Apply aspect ratio letterbox/pillarbox
      const targetRatio = aspectRatioValues[edits.aspectRatio];
      if (targetRatio !== null) {
        const currentRatio = canvasW / canvasH;
        if (Math.abs(currentRatio - targetRatio) > 0.01) {
          if (currentRatio > targetRatio) {
            // Video is wider → pillarbox (black bars on sides)
            canvasH = Math.round(canvasW / targetRatio);
          } else {
            // Video is taller → letterbox (black bars top/bottom)
            canvasW = Math.round(canvasH * targetRatio);
          }
        }
      }

      // Set canvas size
      if (canvas.width !== canvasW || canvas.height !== canvasH) {
        canvas.width = canvasW;
        canvas.height = canvasH;
      }

      // Clear to black (for letterbox/pillarbox)
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvasW, canvasH);

      ctx.save();

      // Apply CSS filter effects (brightness, contrast, saturation, effects)
      const filterStr = effectPreviewStyle.filter;
      if (filterStr && filterStr !== 'none') {
        ctx.filter = filterStr;
      }

      // Calculate draw region (centered, accounting for aspect ratio padding)
      let drawW = canvasW;
      let drawH = canvasH;
      let drawX = 0;
      let drawY = 0;
      if (targetRatio !== null) {
        const srcRatio = sw / sh;
        if (srcRatio > targetRatio) {
          // Video wider than target → fit width, center vertically
          drawW = canvasW;
          drawH = Math.round(canvasW / srcRatio);
          drawY = Math.round((canvasH - drawH) / 2);
        } else {
          // Video taller than target → fit height, center horizontally
          drawH = canvasH;
          drawW = Math.round(canvasH * srcRatio);
          drawX = Math.round((canvasW - drawW) / 2);
        }
      }

      // Apply rotation and flip transforms around center of draw area
      const centerX = drawX + drawW / 2;
      const centerY = drawY + drawH / 2;
      ctx.translate(centerX, centerY);

      if (edits.rotate !== 0) {
        ctx.rotate((edits.rotate * Math.PI) / 180);
      }
      if (edits.flip === 'horizontal' || edits.flip === 'both') {
        ctx.scale(-1, 1);
      }
      if (edits.flip === 'vertical' || edits.flip === 'both') {
        ctx.scale(1, -1);
      }

      // For 90/270 rotation, swap draw dimensions
      const rotated = edits.rotate === 90 || edits.rotate === 270;
      const dw = rotated ? drawH : drawW;
      const dh = rotated ? drawW : drawH;

      ctx.drawImage(video, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      // Text overlay is now handled by fabric.js canvas layer
      ctx.filter = 'none';

      animFrameRef.current = requestAnimationFrame(renderFrame);
    };

    // Render first frame as soon as video data is loaded
    const onLoadedData = () => {
      // Force a single render even when paused
      animFrameRef.current = requestAnimationFrame(renderFrame);
    };
    video.addEventListener('loadeddata', onLoadedData);

    animFrameRef.current = requestAnimationFrame(renderFrame);

    return () => {
      video.removeEventListener('loadeddata', onLoadedData);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [videoUrl, edits.effect, edits.brightness, edits.contrast, edits.saturation,
      edits.rotate, edits.flip, edits.crop, edits.aspectRatio,
      effectPreviewStyle, aspectRatioValues]);

  // ──── fabric.js canvas initialization ────
  useEffect(() => {
    if (!videoUrl || !fabricCanvasRef.current) return;
    // Dynamic import to avoid SSR issues
    let cancelled = false;
    let fabricCanvas: any = null;

    (async () => {
      const fabric = await import('fabric');
      if (cancelled) return;

      const el = fabricCanvasRef.current!;
      fabricCanvas = new fabric.Canvas(el, {
        selection: true,
        preserveObjectStacking: true,
      });
      fabricInstanceRef.current = fabricCanvas;

      // Size the fabric canvas to match the video canvas
      const videoCanvas = canvasRef.current;
      const w = videoCanvas?.width || 640;
      const h = videoCanvas?.height || 360;
      fabricCanvas.setDimensions({ width: w, height: h });

      // fabric.js wraps the <canvas> in a div.canvas-container — position it as overlay
      const wrapper = fabricCanvas.wrapperEl as HTMLDivElement | undefined;
      if (wrapper) {
        wrapper.style.position = 'absolute';
        wrapper.style.inset = '0';
        wrapper.style.width = '100%';
        wrapper.style.height = '100%';
        wrapper.style.zIndex = '10';
      }
      // Also make the upper-canvas fill the wrapper
      const upperCanvas = fabricCanvas.upperCanvasEl as HTMLCanvasElement | undefined;
      if (upperCanvas) {
        upperCanvas.style.width = '100%';
        upperCanvas.style.height = '100%';
      }
      const lowerCanvas = fabricCanvas.lowerCanvasEl as HTMLCanvasElement | undefined;
      if (lowerCanvas) {
        lowerCanvas.style.width = '100%';
        lowerCanvas.style.height = '100%';
      }

      // Pre-create drawing brush so it's ready when user toggles draw mode
      fabricCanvas.freeDrawingBrush = new fabric.PencilBrush(fabricCanvas);
      fabricCanvas.freeDrawingBrush.color = '#ffffff';
      fabricCanvas.freeDrawingBrush.width = 4;

      // Selection tracking
      fabricCanvas.on('selection:created', () => setHasSelection(true));
      fabricCanvas.on('selection:updated', () => setHasSelection(true));
      fabricCanvas.on('selection:cleared', () => setHasSelection(false));

      // Serialize on every change
      const syncOverlays = () => {
        if (!fabricInstanceRef.current) return;
        const objects = fabricInstanceRef.current.getObjects();
        const cw = fabricInstanceRef.current.getWidth();
        const ch = fabricInstanceRef.current.getHeight();
        const elements: OverlayElement[] = [];

        for (const obj of objects) {
          const base = {
            id: obj._overlayId || obj.id || String(Math.random()).slice(2, 10),
            x: ((obj.left ?? 0) / cw) * 100,
            y: ((obj.top ?? 0) / ch) * 100,
          };

          if (obj._overlayType === 'text' && obj.type === 'i-text') {
            elements.push({
              ...base,
              type: 'text',
              text: obj.text || '',
              fontSize: obj.fontSize || 32,
              color: obj.fill as string || '#ffffff',
              bold: (obj.fontWeight === 'bold'),
              italic: (obj.fontStyle === 'italic'),
            });
          } else if (obj._overlayType === 'drawing' && obj.type === 'path') {
            const pathData = obj.path?.map((seg: any[]) => seg.join(' ')).join(' ') || '';
            elements.push({
              ...base,
              type: 'drawing',
              pathData,
              strokeColor: obj.stroke as string || '#ffffff',
              strokeWidth: obj.strokeWidth || 4,
            });
          } else if (obj._overlayType === 'icon') {
            elements.push({
              ...base,
              type: 'icon',
              iconId: obj._iconId || '',
              scale: obj.scaleX || 1,
            });
          }
        }

        setOverlayElementCount(elements.length);

        setFormData((prev) => ({
          ...prev,
          videoEdits: {
            ...(prev.videoEdits ?? defaultEdits),
            overlayElements: elements,
            overlayCanvasWidth: cw,
            overlayCanvasHeight: ch,
          },
        }));
      };

      fabricCanvas.on('object:modified', syncOverlays);
      fabricCanvas.on('object:added', syncOverlays);
      fabricCanvas.on('object:removed', syncOverlays);

      // Backward compat: if legacy overlayText exists but no overlayElements, add it
      const currentEdits = formData.videoEdits ?? defaultEdits;
      if (currentEdits.overlayText && (!currentEdits.overlayElements || currentEdits.overlayElements.length === 0)) {
        const fcWidth = fabricCanvas.getWidth();
        const fcHeight = fabricCanvas.getHeight();
        const textObj = new fabric.IText(currentEdits.overlayText, {
          left: fcWidth * 0.05,
          top: fcHeight * 0.85,
          fontSize: 32,
          fill: currentEdits.textColor || 'white',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 'bold',
          stroke: 'black',
          strokeWidth: 1,
          shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.7)', blur: 6, offsetX: 1, offsetY: 1 }),
        });
        (textObj as any)._overlayType = 'text';
        (textObj as any)._overlayId = 'legacy-text';
        fabricCanvas.add(textObj);
      }

      setFabricReady(true);
    })();

    return () => {
      cancelled = true;
      if (fabricCanvas) {
        fabricCanvas.dispose();
        fabricInstanceRef.current = null;
      }
      setFabricReady(false);
      setHasSelection(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl]);

  // Resize fabric canvas when video canvas dimensions change
  useEffect(() => {
    const fc = fabricInstanceRef.current;
    const vc = canvasRef.current;
    if (!fc || !vc) return;
    const w = vc.width || 640;
    const h = vc.height || 360;
    if (fc.getWidth() !== w || fc.getHeight() !== h) {
      fc.setDimensions({ width: w, height: h });
      fc.renderAll();
    }
  });

  // Sync drawing mode + brush settings
  useEffect(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    fc.isDrawingMode = isDrawingMode;
    if (fc.freeDrawingBrush) {
      fc.freeDrawingBrush.color = drawColor;
      fc.freeDrawingBrush.width = drawWidth;
    }
  }, [isDrawingMode, drawColor, drawWidth]);

  // Mark drawing paths with overlay type
  useEffect(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    const onPathCreated = (e: any) => {
      if (e.path) {
        e.path._overlayType = 'drawing';
        e.path._overlayId = String(Math.random()).slice(2, 10);
      }
    };
    fc.on('path:created', onPathCreated);
    return () => { fc.off('path:created', onPathCreated); };
  }, [fabricReady]);

  // Keyboard Delete/Backspace to remove selected fabric objects
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const fc = fabricInstanceRef.current;
        if (!fc) return;
        // Don't delete if user is editing text inline
        const active = fc.getActiveObject();
        if (active && active.type === 'i-text' && (active as any).isEditing) return;
        // Don't interfere with input/textarea
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        const objects = fc.getActiveObjects();
        if (objects && objects.length > 0) {
          e.preventDefault();
          objects.forEach((obj: any) => fc.remove(obj));
          fc.discardActiveObject();
          fc.renderAll();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fabricReady]);

  // ──── Overlay tool handlers ────
  const handleAddText = useCallback(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;

    import('fabric').then((fabric) => {
      const cw = fc.getWidth();
      const ch = fc.getHeight();
      const textObj = new fabric.IText('Mətn daxil edin', {
        left: cw * 0.1,
        top: ch * 0.4,
        fontSize: 32,
        fill: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontWeight: 'bold',
        stroke: 'black',
        strokeWidth: 1,
        shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.7)', blur: 6, offsetX: 1, offsetY: 1 }),
      });
      (textObj as any)._overlayType = 'text';
      (textObj as any)._overlayId = String(Math.random()).slice(2, 10);
      fc.add(textObj);
      fc.setActiveObject(textObj);
      fc.renderAll();
    });
  }, []);

  const handleToggleDraw = useCallback(() => {
    setIsDrawingMode((prev) => !prev);
  }, []);

  const handleAddIcon = useCallback((iconId: string) => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;

    const icon = OVERLAY_ICONS.find((i) => i.id === iconId);
    if (!icon) return;

    import('fabric').then((fabric) => {
      const cw = fc.getWidth();
      const ch = fc.getHeight();
      const size = Math.min(cw, ch) * 0.15;

      // Create from SVG path
      const path = new fabric.Path(icon.svgPath, {
        left: cw * 0.4,
        top: ch * 0.4,
        fill: '#ffffff',
        stroke: '#000000',
        strokeWidth: 0.5,
        scaleX: size / 24,
        scaleY: size / 24,
        originX: 'center',
        originY: 'center',
      });
      (path as any)._overlayType = 'icon';
      (path as any)._overlayId = String(Math.random()).slice(2, 10);
      (path as any)._iconId = iconId;
      fc.add(path);
      fc.setActiveObject(path);
      fc.renderAll();
    });
  }, []);

  const handleDeleteSelected = useCallback(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    const active = fc.getActiveObjects();
    if (active && active.length > 0) {
      active.forEach((obj: any) => fc.remove(obj));
      fc.discardActiveObject();
      fc.renderAll();
    }
  }, []);

  const previewLabel = formData.video
    ? `${formData.video.name} • ${(formData.video.size / (1024 * 1024)).toFixed(1)}MB`
    : 'Video seçilməyib';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Video (istəyə bağlı)</h3>
          <p className="text-sm text-gray-600 mt-1">
            Qısa, yaxşı işıqlı video elan üçün daha çox baxış gətirir.
          </p>
        </div>
        <Switch
          checked={videoEnabled}
          onChange={handleVideoToggle}
          label="Videonu əlavə et"
          helperText="İstəsəniz sonra əlavə edə bilərsiniz"
        />
      </div>

      {!videoEnabled && (
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
          Video əlavə etmək üçün yuxarıdakı switch-i aktiv edin.
        </div>
      )}

      {videoEnabled && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
          {/* Left Column - Controls */}
          <div className="space-y-2">
            {/* Video File Selection - Always visible */}
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">Video faylı</p>
                  <p className="text-xs text-gray-600 truncate mt-0.5">{previewLabel}</p>
                  {sizeWarning && <p className="text-xs text-amber-600 mt-1">{sizeWarning}</p>}
                  {compressionSuggestion && (
                    <p className={cn(
                      "text-xs mt-1",
                      compressionSuggestion.startsWith('✅') ? 'text-green-600' : 'text-blue-600'
                    )}>
                      {compressionSuggestion}
                    </p>
                  )}
                  {compressionError && <p className="text-xs text-red-600 mt-1">{compressionError}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center cursor-pointer">
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/mov"
                      className="sr-only"
                      onChange={(e) => handleVideoSelect(e.target.files?.[0] || null)}
                    />
                    <span className="px-3 py-1.5 rounded-md bg-primary-600 text-white text-xs font-semibold shadow-sm hover:bg-primary-700 transition-colors">
                      Video seç
                    </span>
                  </label>
                  {formData.video && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleVideoSelect(null)}
                      className="px-2 py-1 text-xs"
                      disabled={isCompressing}
                    >
                      Sil
                    </Button>
                  )}
                  {showCompressionOption && formData.video && compressionSupported && !isCompressing && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCompressVideo}
                      className="px-2 py-1 text-xs border-blue-300 text-blue-600 hover:bg-blue-50"
                    >
                      Sıxışdır
                    </Button>
                  )}
                  {isCompressing && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={abortCompression}
                      className="px-2 py-1 text-xs border-red-300 text-red-600 hover:bg-red-50"
                    >
                      Ləğv et
                    </Button>
                  )}
                </div>
              </div>

              {isCompressing && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Sıxışdırılır...</span>
                    <span>{Math.round(compressionProgress)}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${compressionProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Panels */}
            <CollapsiblePanel
              title="Kəsim (Trim)"
              icon={PanelIcons.trim}
              isOpen={openPanel === 'trim'}
              onToggle={() => togglePanel('trim')}
              disabled={!videoUrl}
              badge={trimRange[0] > 0 || (trimRange[1] > 0 && trimRange[1] < duration) ? 'Aktiv' : undefined}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>Ümumi: {formatTime(duration)}</span>
                  <span>Aralıq: {formatTime(trimRange[0])} – {formatTime(trimRange[1] || duration)}</span>
                </div>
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
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Effektlər"
              icon={PanelIcons.effects}
              isOpen={openPanel === 'effects'}
              onToggle={() => togglePanel('effects')}
              disabled={!videoUrl}
              badge={hasEffectEdit ? edits.effect : undefined}
            >
              <div className="flex flex-wrap gap-1.5">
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
                      'rounded-full border px-2.5 py-1 text-xs font-medium transition-all duration-200',
                      edits.effect === value
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Rəng tənzimləmələri"
              icon={PanelIcons.color}
              isOpen={openPanel === 'color'}
              onToggle={() => togglePanel('color')}
              disabled={!videoUrl}
              badge={hasColorEdit ? 'Dəyişdirildi' : undefined}
            >
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Parlaqlıq</span>
                    <span>{Math.round(edits.brightness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={edits.brightness}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), brightness: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-primary-600 h-1.5"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Kontrast</span>
                    <span>{Math.round(edits.contrast * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={edits.contrast}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), contrast: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-primary-600 h-1.5"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Doyğunluq</span>
                    <span>{Math.round(edits.saturation * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={edits.saturation}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), saturation: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-primary-600 h-1.5"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      videoEdits: { ...(prev.videoEdits ?? defaultEdits), brightness: 0, contrast: 1, saturation: 1 },
                    }))
                  }
                  className="text-xs text-primary-600 hover:underline"
                >
                  Sıfırla
                </button>
              </div>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Transformasiya"
              icon={PanelIcons.transform}
              isOpen={openPanel === 'transform'}
              onToggle={() => togglePanel('transform')}
              disabled={!videoUrl}
              badge={hasTransformEdit ? 'Dəyişdirildi' : undefined}
            >
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-600 mb-1.5">Döndərmə</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      [0, '0°'],
                      [90, '90°'],
                      [180, '180°'],
                      [270, '270°'],
                    ] as Array<[VideoRotation, string]>).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            videoEdits: { ...(prev.videoEdits ?? defaultEdits), rotate: value },
                          }))
                        }
                        className={cn(
                          'px-2.5 py-1 rounded border text-xs font-medium transition-colors',
                          edits.rotate === value
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1.5">Əks etdirmə</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ['none', 'Yox'],
                      ['horizontal', 'Üfüqi'],
                      ['vertical', 'Şaquli'],
                      ['both', 'Hər ikisi'],
                    ] as Array<[VideoFlip, string]>).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            videoEdits: { ...(prev.videoEdits ?? defaultEdits), flip: value },
                          }))
                        }
                        className={cn(
                          'px-2.5 py-1 rounded border text-xs font-medium transition-colors',
                          edits.flip === value
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Sürət</span>
                    <span>{edits.speed}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={4}
                    step={0.25}
                    value={edits.speed}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), speed: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-primary-600 h-1.5"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                    <span>0.25x</span>
                    <span>1x</span>
                    <span>2x</span>
                    <span>4x</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-600 mb-1.5">Nisbət</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ['original', 'Orijinal'],
                      ['16:9', '16:9'],
                      ['9:16', '9:16'],
                      ['4:3', '4:3'],
                      ['1:1', '1:1'],
                    ] as Array<[VideoAspectRatio, string]>).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            videoEdits: { ...(prev.videoEdits ?? defaultEdits), aspectRatio: value },
                          }))
                        }
                        className={cn(
                          'px-2.5 py-1 rounded border text-xs font-medium transition-colors',
                          edits.aspectRatio === value
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Kəsim sahəsi (Crop)"
              icon={PanelIcons.crop}
              isOpen={openPanel === 'crop'}
              onToggle={() => togglePanel('crop')}
              disabled={!videoUrl}
              badge={hasCropEdit ? 'Aktiv' : undefined}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-600 mb-1 block">X offset %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={edits.crop?.x ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setFormData((prev) => ({
                          ...prev,
                          videoEdits: {
                            ...(prev.videoEdits ?? defaultEdits),
                            crop: { ...(prev.videoEdits?.crop ?? { x: 0, y: 0, width: 100, height: 100 }), x: val },
                          },
                        }));
                      }}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 mb-1 block">Y offset %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={edits.crop?.y ?? 0}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setFormData((prev) => ({
                          ...prev,
                          videoEdits: {
                            ...(prev.videoEdits ?? defaultEdits),
                            crop: { ...(prev.videoEdits?.crop ?? { x: 0, y: 0, width: 100, height: 100 }), y: val },
                          },
                        }));
                      }}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 mb-1 block">En (Width) %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={edits.crop?.width ?? 100}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setFormData((prev) => ({
                          ...prev,
                          videoEdits: {
                            ...(prev.videoEdits ?? defaultEdits),
                            crop: { ...(prev.videoEdits?.crop ?? { x: 0, y: 0, width: 100, height: 100 }), width: val },
                          },
                        }));
                      }}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 mb-1 block">Hündürlük (Height) %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={edits.crop?.height ?? 100}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setFormData((prev) => ({
                          ...prev,
                          videoEdits: {
                            ...(prev.videoEdits ?? defaultEdits),
                            crop: { ...(prev.videoEdits?.crop ?? { x: 0, y: 0, width: 100, height: 100 }), height: val },
                          },
                        }));
                      }}
                      className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          crop: { x: 0, y: 0, width: 100, height: 100 },
                        },
                      }))
                    }
                    className="px-2.5 py-1 rounded border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Tam
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          crop: { x: 10, y: 10, width: 80, height: 80 },
                        },
                      }))
                    }
                    className="px-2.5 py-1 rounded border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Mərkəz 80%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          crop: { x: 25, y: 25, width: 50, height: 50 },
                        },
                      }))
                    }
                    className="px-2.5 py-1 rounded border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Mərkəz 50%
                  </button>
                </div>
                {hasCropEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: {
                          ...(prev.videoEdits ?? defaultEdits),
                          crop: undefined,
                        },
                      }))
                    }
                    className="text-xs text-primary-600 hover:underline"
                  >
                    Sıfırla
                  </button>
                )}
              </div>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Səs və musiqi"
              icon={PanelIcons.audio}
              isOpen={openPanel === 'audio'}
              onToggle={() => togglePanel('audio')}
              disabled={!videoUrl}
              badge={hasAudioEdit ? (edits.musicUrl ? 'Musiqi' : edits.addMusic ? 'Musiqi' : edits.muteOriginal ? 'Susduruldu' : 'Musiqi') : undefined}
            >
              <div className="space-y-3">
                {edits.musicUrl ? (
                  <div className="rounded-lg border border-primary-200 bg-primary-50/50 p-3">
                    <p className="text-xs font-medium text-gray-700 mb-2">Seçilmiş musiqi</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{selectedTrackName || 'Musiqi seçildi'}</span>
                      <Button type="button" variant="outline" size="sm" onClick={handleClearMusic} className="text-xs shrink-0">
                        Sil
                      </Button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Orijinal səs söndürüləcək</p>
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Musiqi səsi</span>
                        <span>{Math.round((edits.musicVolume ?? 0.8) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={edits.musicVolume ?? 0.8}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            videoEdits: { ...(prev.videoEdits ?? defaultEdits), musicVolume: parseFloat(e.target.value) },
                          }))
                        }
                        className="w-full accent-primary-600 h-1.5"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-medium text-gray-900 mb-1">Musiqi əlavə et</p>
                      <p className="text-xs text-gray-600 mb-2">Bəzi musiqiləri dinləyin və birini seçin</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={fetchMusicOptions}
                        disabled={musicLoading}
                        className="text-xs"
                      >
                        {musicLoading ? 'Yüklənir...' : musicTracks ? 'Yenilə' : 'Musiqi göstər'}
                      </Button>
                    </div>
                    {musicTracks && musicTracks.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {musicTracks.map((track) => {
                          const isSelected = edits.musicUrl === track.url;
                          const isPlaying = playingTrackId === track.id;
                          return (
                            <div
                              key={track.id}
                              className={cn(
                                "flex items-center gap-2 rounded border p-2 transition-colors",
                                isPlaying ? "border-primary-400 bg-primary-50" : isSelected ? "border-green-400 bg-green-50" : "border-gray-200 bg-white"
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => handlePlayPreview(track.id, track.url)}
                                className={cn(
                                  "shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                                  isPlaying ? "bg-primary-200 text-primary-700" : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                                )}
                                title={isPlaying ? 'Dayandır' : 'Dinlə'}
                              >
                                {isPlaying ? (
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                                ) : (
                                  <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                )}
                              </button>
                              <span className="flex-1 text-xs font-medium text-gray-700 truncate">{track.name}</span>
                              {isSelected ? (
                                <span className="px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded shrink-0">Seçildi</span>
                              ) : (
                                <Button type="button" variant="outline" size="sm" onClick={() => handleSelectMusic(track)} className="text-xs shrink-0">
                                  Seç
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {musicTracks && musicTracks.length === 0 && (
                      <p className="text-xs text-amber-600">Musiqi tapılmadı. Əlavə edin: apps/api/src/media/background-music.config.ts</p>
                    )}
                  </>
                )}
                {!edits.musicUrl && (
                  <Switch
                    checked={edits.muteOriginal}
                    onChange={(checked) =>
                      setFormData((prev) => ({
                        ...prev,
                        videoEdits: { ...(prev.videoEdits ?? defaultEdits), muteOriginal: checked },
                      }))
                    }
                    label="Orijinal səsi söndür"
                    helperText="Musiqi əlavə etməsəniz belə video səssiz oynaya bilər"
                  />
                )}
                {musicUrl && <audio ref={audioRef} src={musicUrl} className="hidden" onEnded={() => setPlayingTrackId(null)} />}
              </div>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Overlay (Mətn, Çəkmək, İkon)"
              icon={PanelIcons.overlay}
              isOpen={openPanel === 'overlay'}
              onToggle={() => togglePanel('overlay')}
              disabled={!videoUrl}
              badge={hasOverlayEdit ? `${overlayElementCount}` : undefined}
            >
              <OverlayTools
                elementCount={overlayElementCount}
                isDrawingMode={isDrawingMode}
                drawColor={drawColor}
                drawWidth={drawWidth}
                onAddText={handleAddText}
                onToggleDraw={handleToggleDraw}
                onDrawColorChange={setDrawColor}
                onDrawWidthChange={setDrawWidth}
                onAddIcon={handleAddIcon}
                onDeleteSelected={handleDeleteSelected}
                hasSelection={hasSelection}
              />
            </CollapsiblePanel>
          </div>

          {/* Right Column - Video Preview */}
          <div className="lg:sticky lg:top-24 h-fit">
            <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
              <div
                ref={previewRef}
                className={cn(
                  "relative overflow-hidden rounded-lg bg-black",
                  edits.aspectRatio === '9:16' ? 'aspect-[9/16] max-h-[400px] mx-auto' :
                  edits.aspectRatio === '4:3' ? 'aspect-[4/3]' :
                  edits.aspectRatio === '1:1' ? 'aspect-square' :
                  'aspect-video'
                )}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                {videoUrl ? (
                  <>
                    {/* Hidden video element - provides frames to canvas */}
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      className="hidden"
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
                    {/* Video canvas renders video frames + effects (background layer) */}
                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                    {/* fabric.js canvas overlay for interactive elements.
                        fabric.js wraps the <canvas> in a div — we style the wrapper via useEffect. */}
                    <canvas
                      ref={fabricCanvasRef}
                    />
                    {/* Video controls — pointer-events-none so fabric canvas stays interactive,
                        individual buttons get pointer-events-auto */}
                    <div
                      className={cn(
                        'absolute inset-x-0 bottom-0 z-20 transition-opacity duration-200 pointer-events-none',
                        isHovered || !isPlaying ? 'opacity-100' : 'opacity-0'
                      )}
                    >
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 px-2 pb-1 pointer-events-auto">
                        <input
                          type="range"
                          min={trimRange[0]}
                          max={trimRange[1] || duration || 1}
                          step={0.1}
                          value={Math.min(playhead, trimRange[1] || duration || 1)}
                          onChange={(e) => handleScrub(Number(e.target.value))}
                          disabled={!videoUrl}
                          className="w-full accent-red-500 h-1"
                        />
                        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-white/90">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={isPlaying ? handlePause : handlePlay}
                              disabled={!videoUrl}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 disabled:opacity-40"
                            >
                              {isPlaying ? (
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                                  <rect x="6" y="5" width="4" height="14" rx="1" />
                                  <rect x="14" y="5" width="4" height="14" rx="1" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                                  <path d="M8 5.14v13.72a1 1 0 001.5.86l10.29-6.86a1 1 0 000-1.72L9.5 4.28A1 1 0 008 5.14z" />
                                </svg>
                              )}
                            </button>
                            <span>{formatTime(playhead)} / {formatTime(trimRange[1] || duration)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={toggleMute}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
                            >
                              {edits.muteOriginal ? (
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                                  <path d="M23 9l-6 6M17 9l6 6" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                                  <path d="M15 9a5 5 0 010 6" />
                                </svg>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={toggleFullscreen}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
                            >
                              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-white/70">
                    Preview üçün video seçin
                  </div>
                )}
              </div>

              {/* Quick info below preview */}
              {videoUrl && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-gray-500">
                  {hasEffectEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">{edits.effect}</span>
                  )}
                  {hasColorEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">Rəng</span>
                  )}
                  {hasTransformEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">
                      {edits.rotate !== 0 && `${edits.rotate}°`}
                      {edits.speed !== 1 && ` ${edits.speed}x`}
                    </span>
                  )}
                  {hasCropEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">Kəsim</span>
                  )}
                  {hasAudioEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">
                      {edits.muteOriginal ? 'Səssiz' : 'Musiqi'}
                    </span>
                  )}
                  {hasOverlayEdit && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded">Overlay ({overlayElementCount})</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
