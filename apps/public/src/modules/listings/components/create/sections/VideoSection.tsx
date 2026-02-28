'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Button, Switch } from '@/design-system';
import { cn } from '@/design-system/utils';
import type { CreateListingFormData, VideoEdits, VideoEffect, VideoRotation, VideoFlip, VideoAspectRatio, VideoCrop, OverlayElement } from '../../../types';
import { useVideoCompression } from '@/shared/hooks/useVideoCompression';
import { VideoPreview } from './video-editor/VideoPreview';
import { EditorToolbar } from './video-editor/EditorToolbar';
import { TrimPanel } from './video-editor/panels/TrimPanel';
import { EffectsPanel } from './video-editor/panels/EffectsPanel';
import { ColorPanel } from './video-editor/panels/ColorPanel';
import { TransformPanel } from './video-editor/panels/TransformPanel';
import { CropPanel } from './video-editor/panels/CropPanel';
import { AudioPanel } from './video-editor/panels/AudioPanel';
import { OverlayPanel } from './video-editor/panels/OverlayPanel';
import { EmojiPicker } from './video-editor/overlay/EmojiPicker';
import type { PanelId } from './video-editor/types';

interface VideoSectionProps {
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
}

const MAX_VIDEO_SIZE_MB = 250;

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

export function VideoSection({ formData, setFormData }: VideoSectionProps) {
  const [videoEnabled, setVideoEnabled] = useState(!!formData.video);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [selectedTrackName, setSelectedTrackName] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trimRange, setTrimRange] = useState<[number, number]>([
    formData.videoEdits?.trimStart ?? 0,
    formData.videoEdits?.trimEnd ?? 0,
  ]);
  const [sizeWarning, setSizeWarning] = useState<string | null>(null);
  const [showCompressionOption, setShowCompressionOption] = useState(false);
  const [compressionSuggestion, setCompressionSuggestion] = useState<string | null>(null);
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);

  // fabric.js overlay state
  const [fabricReady, setFabricReady] = useState(false);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [drawColor, setDrawColor] = useState('#ffffff');
  const [drawWidth, setDrawWidth] = useState(4);
  const [hasSelection, setHasSelection] = useState(false);
  const [overlayElementCount, setOverlayElementCount] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const {
    compress, abort: abortCompression, needsCompression,
    isCompressing, progress: compressionProgress, error: compressionError,
    isSupported: compressionSupported,
  } = useVideoCompression();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<HTMLCanvasElement>(null);
  const fabricInstanceRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const edits = formData.videoEdits ?? defaultEdits;

  // Badge computation
  const hasEffectEdit = edits.effect !== 'none';
  const hasColorEdit = edits.brightness !== 0 || edits.contrast !== 1 || edits.saturation !== 1;
  const hasTransformEdit = edits.rotate !== 0 || edits.flip !== 'none' || edits.speed !== 1 || edits.aspectRatio !== 'original';
  const hasCropEdit = !!(edits.crop && (edits.crop.width !== 100 || edits.crop.height !== 100 || edits.crop.x !== 0 || edits.crop.y !== 0));
  const hasAudioEdit = edits.muteOriginal || edits.music !== null || edits.addMusic || !!edits.musicUrl;
  const hasOverlayEdit = (edits.overlayElements?.length ?? 0) > 0 || edits.overlayText !== '';

  const badges = useMemo(() => ({
    trim: trimRange[0] > 0 || (trimRange[1] > 0 && trimRange[1] < duration) ? '!' : undefined,
    effects: hasEffectEdit ? edits.effect : undefined,
    color: hasColorEdit ? '!' : undefined,
    transform: hasTransformEdit ? '!' : undefined,
    crop: hasCropEdit ? '!' : undefined,
    audio: hasAudioEdit ? '!' : undefined,
    overlay: hasOverlayEdit ? String(overlayElementCount) : undefined,
  }), [trimRange, duration, hasEffectEdit, edits.effect, hasColorEdit, hasTransformEdit, hasCropEdit, hasAudioEdit, hasOverlayEdit, overlayElementCount]);

  // Helper to update edits
  const updateEdits = useCallback((patch: Partial<VideoEdits>) => {
    setFormData((prev) => ({
      ...prev,
      videoEdits: { ...(prev.videoEdits ?? defaultEdits), ...patch },
    }));
  }, [setFormData]);

  // ──── Video file management ────
  useEffect(() => { setVideoEnabled(!!formData.video); }, [formData.video]);

  useEffect(() => {
    if (!formData.video) { setVideoUrl(null); setDuration(0); setTrimRange([0, 0]); return; }
    const url = URL.createObjectURL(formData.video);
    setVideoUrl(url);
    return () => { URL.revokeObjectURL(url); };
  }, [formData.video]);

  useEffect(() => {
    if (!edits.music) { if (!edits.musicUrl) setMusicUrl(null); return; }
    const url = URL.createObjectURL(edits.music);
    setMusicUrl(url);
    return () => { URL.revokeObjectURL(url); };
  }, [edits.music]);

  useEffect(() => {
    if (edits.musicUrl && !edits.music) setMusicUrl(edits.musicUrl);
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
    updateEdits({ trimStart: trimRange[0], trimEnd: trimRange[1] });
  }, [trimRange, updateEdits]);

  const handleVideoToggle = (checked: boolean) => {
    setVideoEnabled(checked);
    if (!checked) {
      setFormData((prev) => ({ ...prev, video: null, videoEdits: { ...defaultEdits } }));
      setVideoUrl(null); setDuration(0); setTrimRange([0, 0]); setOpenPanel(null);
    }
  };

  const handleVideoSelect = useCallback(async (file: File | null) => {
    if (!file) {
      setFormData((prev) => ({ ...prev, video: null, videoEdits: { ...defaultEdits } }));
      setVideoUrl(null); setDuration(0); setTrimRange([0, 0]); setSizeWarning(null);
      setShowCompressionOption(false); setCompressionSuggestion(null); setOpenPanel(null);
      return;
    }
    const sizeMb = file.size / (1024 * 1024);
    setSizeWarning(sizeMb > MAX_VIDEO_SIZE_MB ? `Video ${sizeMb.toFixed(1)}MB-dir. Tövsiyə: ${MAX_VIDEO_SIZE_MB}MB və ya daha az.` : null);
    if (compressionSupported) {
      const check = await needsCompression(file);
      setShowCompressionOption(check.shouldCompress);
      setCompressionSuggestion(check.shouldCompress ? (check.reason || 'Video sıxışdırılması tövsiyə olunur') : null);
    }
    setFormData((prev) => ({
      ...prev, video: file,
      videoEdits: { ...(prev.videoEdits ?? defaultEdits), trimStart: 0, trimEnd: 0 },
    }));
    setTrimRange([0, 0]);
  }, [compressionSupported, needsCompression, setFormData]);

  const handleCompressVideo = useCallback(async () => {
    if (!formData.video) return;
    try {
      const result = await compress(formData.video, { quality: 'medium' });
      if (result) {
        const compressedFile = new File([result.blob], formData.video.name.replace(/\.[^/.]+$/, '.webm'), { type: result.blob.type });
        setFormData((prev) => ({ ...prev, video: compressedFile }));
        setShowCompressionOption(false); setCompressionSuggestion(null); setSizeWarning(null);
        const ratio = Math.round((1 - result.compressedSize / result.originalSize) * 100);
        setCompressionSuggestion(`Video ${ratio}% kiçildildi: ${(result.originalSize / (1024 * 1024)).toFixed(1)}MB → ${(result.compressedSize / (1024 * 1024)).toFixed(1)}MB`);
        setTimeout(() => setCompressionSuggestion(null), 5000);
      }
    } catch (err) { console.error('Compression failed:', err); }
  }, [formData.video, compress, setFormData]);

  // ──── Playback handlers ────
  const handlePlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < trimRange[0] || video.currentTime > trimRange[1]) video.currentTime = trimRange[0];
    await video.play();
    setIsPlaying(true);
  };

  const handlePause = () => { videoRef.current?.pause(); setIsPlaying(false); };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const audio = audioRef.current;
    if (audio && musicUrl && !audio.paused && audio.readyState >= 2) {
      if (Math.abs(audio.currentTime - video.currentTime) > 0.25) audio.currentTime = video.currentTime;
    }
    if (video.currentTime > trimRange[1]) {
      video.currentTime = trimRange[0]; video.pause(); setIsPlaying(false);
    }
    setPlayhead(video.currentTime);
  };

  const handleSeeked = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < trimRange[0]) video.currentTime = trimRange[0];
    if (video.currentTime > trimRange[1]) video.currentTime = trimRange[1];
    setPlayhead(video.currentTime);
  };

  const handlePlayStateChange = (playing: boolean) => {
    setIsPlaying(playing);
    const audio = audioRef.current;
    const video = videoRef.current;
    if (!audio || !video || !musicUrl) return;
    if (playing) {
      // Only sync time if audio is loaded enough
      if (audio.readyState >= 2) {
        audio.currentTime = video.currentTime;
      }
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

  // ──── Audio handlers ────
  const handleSelectTrack = (track: { id: string; url: string; name: string }) => {
    updateEdits({ musicUrl: track.url, muteOriginal: true, addMusic: true });
    setMusicUrl(track.url);
    setSelectedTrackName(track.name);
  };

  const handleClearMusic = () => {
    updateEdits({ musicUrl: null, addMusic: false, muteOriginal: false });
    setMusicUrl(null); setSelectedTrackName(null);
  };

  // ──── fabric.js canvas initialization ────
  useEffect(() => {
    if (!videoUrl || !fabricCanvasRef.current) return;
    let cancelled = false;
    let fabricCanvas: any = null;

    (async () => {
      const fabric = await import('fabric');
      if (cancelled) return;
      const el = fabricCanvasRef.current!;
      fabricCanvas = new fabric.Canvas(el, { selection: true, preserveObjectStacking: true });
      fabricInstanceRef.current = fabricCanvas;

      const videoCanvas = canvasRef.current;
      const w = videoCanvas?.width || 640;
      const h = videoCanvas?.height || 360;
      fabricCanvas.setDimensions({ width: w, height: h });

      const wrapper = fabricCanvas.wrapperEl as HTMLDivElement | undefined;
      if (wrapper) { wrapper.style.position = 'absolute'; wrapper.style.inset = '0'; wrapper.style.width = '100%'; wrapper.style.height = '100%'; wrapper.style.zIndex = '10'; }
      const upperCanvas = fabricCanvas.upperCanvasEl as HTMLCanvasElement | undefined;
      if (upperCanvas) { upperCanvas.style.width = '100%'; upperCanvas.style.height = '100%'; }
      const lowerCanvas = fabricCanvas.lowerCanvasEl as HTMLCanvasElement | undefined;
      if (lowerCanvas) { lowerCanvas.style.width = '100%'; lowerCanvas.style.height = '100%'; }

      fabricCanvas.freeDrawingBrush = new fabric.PencilBrush(fabricCanvas);
      fabricCanvas.freeDrawingBrush.color = '#ffffff';
      fabricCanvas.freeDrawingBrush.width = 4;

      fabricCanvas.on('selection:created', () => setHasSelection(true));
      fabricCanvas.on('selection:updated', () => setHasSelection(true));
      fabricCanvas.on('selection:cleared', () => setHasSelection(false));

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
            elements.push({ ...base, type: 'text', text: obj.text || '', fontSize: obj.fontSize || 32, color: obj.fill as string || '#ffffff', bold: obj.fontWeight === 'bold', italic: obj.fontStyle === 'italic' });
          } else if (obj._overlayType === 'drawing' && obj.type === 'path') {
            const pathData = obj.path?.map((seg: any[]) => seg.join(' ')).join(' ') || '';
            elements.push({ ...base, type: 'drawing', pathData, strokeColor: obj.stroke as string || '#ffffff', strokeWidth: obj.strokeWidth || 4 });
          } else if (obj._overlayType === 'icon') {
            elements.push({ ...base, type: 'icon', iconId: obj._iconId || '', scale: obj.scaleX || 1 });
          } else if (obj._overlayType === 'emoji') {
            elements.push({ ...base, type: 'emoji', emoji: obj._emoji || '', emojiUnified: obj._emojiUnified || '', scale: obj.scaleX || 1 });
          }
        }
        setOverlayElementCount(elements.length);
        setFormData((prev) => ({
          ...prev,
          videoEdits: { ...(prev.videoEdits ?? defaultEdits), overlayElements: elements, overlayCanvasWidth: cw, overlayCanvasHeight: ch },
        }));
      };

      fabricCanvas.on('object:modified', syncOverlays);
      fabricCanvas.on('object:added', syncOverlays);
      fabricCanvas.on('object:removed', syncOverlays);

      // Backward compat: legacy overlayText
      const currentEdits = formData.videoEdits ?? defaultEdits;
      if (currentEdits.overlayText && (!currentEdits.overlayElements || currentEdits.overlayElements.length === 0)) {
        const fcWidth = fabricCanvas.getWidth();
        const fcHeight = fabricCanvas.getHeight();
        const textObj = new fabric.IText(currentEdits.overlayText, {
          left: fcWidth * 0.05, top: fcHeight * 0.85, fontSize: 32,
          fill: currentEdits.textColor || 'white', fontFamily: 'Arial, sans-serif', fontWeight: 'bold',
          stroke: 'black', strokeWidth: 1,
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
      if (fabricCanvas) { fabricCanvas.dispose(); fabricInstanceRef.current = null; }
      setFabricReady(false); setHasSelection(false);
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
    if (fc.getWidth() !== w || fc.getHeight() !== h) { fc.setDimensions({ width: w, height: h }); fc.renderAll(); }
  });

  // Sync drawing mode + brush
  useEffect(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    fc.isDrawingMode = isDrawingMode;
    if (fc.freeDrawingBrush) { fc.freeDrawingBrush.color = drawColor; fc.freeDrawingBrush.width = drawWidth; }
  }, [isDrawingMode, drawColor, drawWidth]);

  // Mark drawing paths
  useEffect(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    const onPathCreated = (e: any) => { if (e.path) { e.path._overlayType = 'drawing'; e.path._overlayId = String(Math.random()).slice(2, 10); } };
    fc.on('path:created', onPathCreated);
    return () => { fc.off('path:created', onPathCreated); };
  }, [fabricReady]);

  // Delete/Backspace for selected objects
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const fc = fabricInstanceRef.current;
        if (!fc) return;
        const active = fc.getActiveObject();
        if (active && active.type === 'i-text' && (active as any).isEditing) return;
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const objects = fc.getActiveObjects();
        if (objects && objects.length > 0) { e.preventDefault(); objects.forEach((obj: any) => fc.remove(obj)); fc.discardActiveObject(); fc.renderAll(); }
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
        left: cw * 0.1, top: ch * 0.4, fontSize: 32,
        fill: '#ffffff', fontFamily: 'Arial, sans-serif', fontWeight: 'bold',
        stroke: 'black', strokeWidth: 1,
        shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.7)', blur: 6, offsetX: 1, offsetY: 1 }),
      });
      (textObj as any)._overlayType = 'text';
      (textObj as any)._overlayId = String(Math.random()).slice(2, 10);
      fc.add(textObj); fc.setActiveObject(textObj); fc.renderAll();
    });
  }, []);

  const handleToggleDraw = useCallback(() => { setIsDrawingMode((prev) => !prev); }, []);

  const handleAddEmoji = useCallback((emoji: { native: string; unified: string }) => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    setShowEmojiPicker(false);

    // Use Twemoji PNG from CDN (renders more reliably on canvas than SVG)
    const url = `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/${emoji.unified}.png`;

    import('fabric').then(async (fabric) => {
      const cw = fc.getWidth();
      const ch = fc.getHeight();
      const size = Math.min(cw, ch) * 0.15;

      try {
        const img = await fabric.Image.fromURL(url, { crossOrigin: 'anonymous' });
        img.set({
          left: cw * 0.4,
          top: ch * 0.4,
          scaleX: size / (img.width || 72),
          scaleY: size / (img.height || 72),
          originX: 'center',
          originY: 'center',
        });
        (img as any)._overlayType = 'emoji';
        (img as any)._overlayId = String(Math.random()).slice(2, 10);
        (img as any)._emoji = emoji.native;
        (img as any)._emojiUnified = emoji.unified;
        fc.add(img);
        fc.setActiveObject(img);
        fc.renderAll();
      } catch (err) {
        // Fallback: render native emoji as text on canvas
        const textObj = new fabric.IText(emoji.native, {
          left: cw * 0.4,
          top: ch * 0.4,
          fontSize: Math.round(size),
          fontFamily: 'Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif',
          originX: 'center',
          originY: 'center',
        });
        (textObj as any)._overlayType = 'emoji';
        (textObj as any)._overlayId = String(Math.random()).slice(2, 10);
        (textObj as any)._emoji = emoji.native;
        (textObj as any)._emojiUnified = emoji.unified;
        fc.add(textObj);
        fc.setActiveObject(textObj);
        fc.renderAll();
      }
    });
  }, []);

  const handleDeleteSelected = useCallback(() => {
    const fc = fabricInstanceRef.current;
    if (!fc) return;
    const active = fc.getActiveObjects();
    if (active && active.length > 0) { active.forEach((obj: any) => fc.remove(obj)); fc.discardActiveObject(); fc.renderAll(); }
  }, []);

  const previewLabel = formData.video
    ? `${formData.video.name} • ${(formData.video.size / (1024 * 1024)).toFixed(1)}MB`
    : 'Video seçilməyib';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Video (istəyə bağlı)</h3>
          <p className="text-sm text-gray-600 mt-1">Qısa, yaxşı işıqlı video elan üçün daha çox baxış gətirir.</p>
        </div>
        <Switch checked={videoEnabled} onChange={handleVideoToggle} label="Videonu əlavə et" helperText="İstəsəniz sonra əlavə edə bilərsiniz" />
      </div>

      {!videoEnabled && (
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">
          Video əlavə etmək üçün yuxarıdakı switch-i aktiv edin.
        </div>
      )}

      {videoEnabled && (
        <div className="mt-6 rounded-xl bg-gray-950 p-4 lg:p-6 space-y-4">
          {/* File selection bar */}
          <div className="rounded-xl bg-gray-900 border border-gray-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-100">Video faylı</p>
                <p className="text-xs text-gray-400 truncate mt-0.5">{previewLabel}</p>
                {sizeWarning && <p className="text-xs text-amber-400 mt-1">{sizeWarning}</p>}
                {compressionSuggestion && (
                  <p className={cn("text-xs mt-1", compressionSuggestion.includes('kiçildildi') ? 'text-green-400' : 'text-blue-400')}>
                    {compressionSuggestion}
                  </p>
                )}
                {compressionError && <p className="text-xs text-red-400 mt-1">{compressionError}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center cursor-pointer">
                  <input type="file" accept="video/mp4,video/webm,video/quicktime,video/mov" className="sr-only"
                    onChange={(e) => handleVideoSelect(e.target.files?.[0] || null)} />
                  <Button type="button" variant="primary" size="sm" className="min-h-[44px] pointer-events-none">
                    Video seç
                  </Button>
                </label>
                {formData.video && (
                  <Button type="button" variant="outline" onClick={() => handleVideoSelect(null)}
                    className="px-3 py-2 text-xs border-gray-700 text-gray-300 hover:bg-gray-800 min-h-[44px]" disabled={isCompressing}>
                    Sil
                  </Button>
                )}
                {showCompressionOption && formData.video && compressionSupported && !isCompressing && (
                  <Button type="button" variant="outline" onClick={handleCompressVideo}
                    className="px-3 py-2 text-xs border-blue-500/30 text-blue-400 hover:bg-blue-500/10 min-h-[44px]">
                    Sıxışdır
                  </Button>
                )}
                {isCompressing && (
                  <Button type="button" variant="outline" onClick={abortCompression}
                    className="px-3 py-2 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10 min-h-[44px]">
                    Ləğv et
                  </Button>
                )}
              </div>
            </div>
            {isCompressing && (
              <div className="mt-3 space-y-1">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>Sıxışdırılır...</span>
                  <span>{Math.round(compressionProgress)}%</span>
                </div>
                <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-300 rounded-full" style={{ width: `${compressionProgress}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Video Preview - Full Width */}
          <VideoPreview
            videoUrl={videoUrl}
            edits={edits}
            trimRange={trimRange}
            duration={duration}
            isPlaying={isPlaying}
            playhead={playhead}
            videoRef={videoRef}
            canvasRef={canvasRef}
            fabricCanvasRef={fabricCanvasRef}
            previewRef={previewRef}
            onPlay={handlePlay}
            onPause={handlePause}
            onScrub={handleScrub}
            onTimeUpdate={handleTimeUpdate}
            onSeeked={handleSeeked}
            onLoadedMetadata={setDuration}
            onPlayStateChange={handlePlayStateChange}
            onMuteToggle={() => updateEdits({ muteOriginal: !edits.muteOriginal })}
          />

          {/* Horizontal Toolbar */}
          <EditorToolbar
            activePanel={openPanel}
            onPanelToggle={(panel) => setOpenPanel((prev) => prev === panel ? null : panel)}
            disabled={!videoUrl}
            badges={badges}
          />

          {/* Active Panel */}
          {openPanel && videoUrl && (
            <div className="rounded-xl bg-gray-900 border border-gray-800 p-4 lg:p-5">
              {openPanel === 'trim' && (
                <TrimPanel
                  duration={duration}
                  trimRange={trimRange}
                  onTrimChange={(value) => { setTrimRange(value); if (videoRef.current) videoRef.current.currentTime = value[0]; }}
                  disabled={!videoUrl || duration === 0}
                />
              )}
              {openPanel === 'effects' && (
                <EffectsPanel currentEffect={edits.effect} onChange={(effect) => updateEdits({ effect })} />
              )}
              {openPanel === 'color' && (
                <ColorPanel
                  brightness={edits.brightness} contrast={edits.contrast} saturation={edits.saturation}
                  onBrightnessChange={(v) => updateEdits({ brightness: v })}
                  onContrastChange={(v) => updateEdits({ contrast: v })}
                  onSaturationChange={(v) => updateEdits({ saturation: v })}
                  onReset={() => updateEdits({ brightness: 0, contrast: 1, saturation: 1 })}
                />
              )}
              {openPanel === 'transform' && (
                <TransformPanel
                  rotate={edits.rotate} flip={edits.flip} speed={edits.speed} aspectRatio={edits.aspectRatio}
                  onRotateChange={(v) => updateEdits({ rotate: v })}
                  onFlipChange={(v) => updateEdits({ flip: v })}
                  onSpeedChange={(v) => updateEdits({ speed: v })}
                  onAspectRatioChange={(v) => updateEdits({ aspectRatio: v })}
                />
              )}
              {openPanel === 'crop' && (
                <CropPanel
                  crop={edits.crop}
                  onCropChange={(crop) => updateEdits({ crop })}
                  hasCropEdit={hasCropEdit}
                />
              )}
              {openPanel === 'audio' && (
                <AudioPanel
                  musicUrl={edits.musicUrl || null}
                  selectedTrackName={selectedTrackName}
                  muteOriginal={edits.muteOriginal}
                  musicVolume={edits.musicVolume ?? 0.8}
                  onSelectTrack={handleSelectTrack}
                  onClearMusic={handleClearMusic}
                  onMuteChange={(v) => updateEdits({ muteOriginal: v })}
                  onMusicVolumeChange={(v) => updateEdits({ musicVolume: v })}
                />
              )}
              {openPanel === 'overlay' && (
                <div className="relative">
                  <OverlayPanel
                    elementCount={overlayElementCount}
                    isDrawingMode={isDrawingMode}
                    drawColor={drawColor}
                    drawWidth={drawWidth}
                    hasSelection={hasSelection}
                    onAddText={handleAddText}
                    onToggleDraw={handleToggleDraw}
                    onDrawColorChange={setDrawColor}
                    onDrawWidthChange={setDrawWidth}
                    onAddEmoji={() => setShowEmojiPicker((prev) => !prev)}
                    onDeleteSelected={handleDeleteSelected}
                  />
                  <EmojiPicker
                    open={showEmojiPicker}
                    onClose={() => setShowEmojiPicker(false)}
                    onSelect={handleAddEmoji}
                  />
                </div>
              )}
            </div>
          )}

          {/* Quick status tags */}
          {videoUrl && (
            <div className="flex flex-wrap gap-1.5">
              {hasEffectEdit && <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">{edits.effect}</span>}
              {hasColorEdit && <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">Rəng</span>}
              {hasTransformEdit && (
                <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">
                  {edits.rotate !== 0 && `${edits.rotate}°`}{edits.speed !== 1 && ` ${edits.speed}x`}
                </span>
              )}
              {hasCropEdit && <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">Kəsim</span>}
              {hasAudioEdit && <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">{edits.muteOriginal ? 'Səssiz' : 'Musiqi'}</span>}
              {hasOverlayEdit && <span className="px-2 py-1 text-[10px] font-medium bg-gray-800 text-gray-400 rounded-lg">Overlay ({overlayElementCount})</span>}
            </div>
          )}

          {/* Hidden music audio element */}
          {musicUrl && <audio ref={audioRef} src={musicUrl} preload="auto" className="hidden" />}
        </div>
      )}
    </div>
  );
}
