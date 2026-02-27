'use client';

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { cn } from '@/design-system/utils';
import type { VideoEdits, VideoEffect, VideoAspectRatio } from '@/modules/listings/types';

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

const MAX_CANVAS_WIDTH = 1280;

interface VideoPreviewProps {
  videoUrl: string | null;
  edits: VideoEdits;
  trimRange: [number, number];
  duration: number;
  isPlaying: boolean;
  playhead: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fabricCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  previewRef: React.RefObject<HTMLDivElement | null>;
  onPlay: () => void;
  onPause: () => void;
  onScrub: (value: number) => void;
  onTimeUpdate: () => void;
  onSeeked: () => void;
  onLoadedMetadata: (duration: number) => void;
  onPlayStateChange: (playing: boolean) => void;
  onMuteToggle: () => void;
}

const formatTime = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export function VideoPreview({
  videoUrl, edits, trimRange, duration, isPlaying, playhead,
  videoRef, canvasRef, fabricCanvasRef, previewRef,
  onPlay, onPause, onScrub, onTimeUpdate, onSeeked,
  onLoadedMetadata, onPlayStateChange, onMuteToggle,
}: VideoPreviewProps) {
  const animFrameRef = useRef<number>(0);

  const effectPreviewStyle = useMemo(() => {
    const filters: string[] = [];
    if (edits.effect !== 'none') filters.push(effectStyles[edits.effect]);
    if (edits.brightness !== 0) filters.push(`brightness(${1 + edits.brightness})`);
    if (edits.contrast !== 1) filters.push(`contrast(${edits.contrast})`);
    if (edits.saturation !== 1) filters.push(`saturate(${edits.saturation})`);
    return { filter: filters.length > 0 ? filters.join(' ') : 'none' };
  }, [edits.effect, edits.brightness, edits.contrast, edits.saturation]);

  const aspectRatioValues: Record<VideoAspectRatio, number | null> = useMemo(() => ({
    '16:9': 16 / 9, '9:16': 9 / 16, '4:3': 4 / 3, '1:1': 1, 'original': null,
  }), []);

  // Canvas rendering loop
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = () => {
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

      let sx = 0, sy = 0, sw = vw, sh = vh;
      if (edits.crop && (edits.crop.width !== 100 || edits.crop.height !== 100 || edits.crop.x !== 0 || edits.crop.y !== 0)) {
        sx = Math.round(vw * edits.crop.x / 100);
        sy = Math.round(vh * edits.crop.y / 100);
        sw = Math.round(vw * edits.crop.width / 100);
        sh = Math.round(vh * edits.crop.height / 100);
      }

      let canvasW = sw;
      let canvasH = sh;
      if (canvasW > MAX_CANVAS_WIDTH) {
        const scale = MAX_CANVAS_WIDTH / canvasW;
        canvasW = MAX_CANVAS_WIDTH;
        canvasH = Math.round(canvasH * scale);
      }

      const targetRatio = aspectRatioValues[edits.aspectRatio];
      if (targetRatio !== null) {
        const currentRatio = canvasW / canvasH;
        if (Math.abs(currentRatio - targetRatio) > 0.01) {
          if (currentRatio > targetRatio) {
            canvasH = Math.round(canvasW / targetRatio);
          } else {
            canvasW = Math.round(canvasH * targetRatio);
          }
        }
      }

      if (canvas.width !== canvasW || canvas.height !== canvasH) {
        canvas.width = canvasW;
        canvas.height = canvasH;
      }

      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.save();

      const filterStr = effectPreviewStyle.filter;
      if (filterStr && filterStr !== 'none') ctx.filter = filterStr;

      let drawW = canvasW, drawH = canvasH, drawX = 0, drawY = 0;
      if (targetRatio !== null) {
        const srcRatio = sw / sh;
        if (srcRatio > targetRatio) {
          drawW = canvasW;
          drawH = Math.round(canvasW / srcRatio);
          drawY = Math.round((canvasH - drawH) / 2);
        } else {
          drawH = canvasH;
          drawW = Math.round(canvasH * srcRatio);
          drawX = Math.round((canvasW - drawW) / 2);
        }
      }

      const centerX = drawX + drawW / 2;
      const centerY = drawY + drawH / 2;
      ctx.translate(centerX, centerY);
      if (edits.rotate !== 0) ctx.rotate((edits.rotate * Math.PI) / 180);
      if (edits.flip === 'horizontal' || edits.flip === 'both') ctx.scale(-1, 1);
      if (edits.flip === 'vertical' || edits.flip === 'both') ctx.scale(1, -1);

      const rotated = edits.rotate === 90 || edits.rotate === 270;
      const dw = rotated ? drawH : drawW;
      const dh = rotated ? drawW : drawH;
      ctx.drawImage(video, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      ctx.filter = 'none';

      animFrameRef.current = requestAnimationFrame(renderFrame);
    };

    const onLoadedData = () => {
      animFrameRef.current = requestAnimationFrame(renderFrame);
    };
    video.addEventListener('loadeddata', onLoadedData);
    animFrameRef.current = requestAnimationFrame(renderFrame);

    return () => {
      video.removeEventListener('loadeddata', onLoadedData);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [videoUrl, edits.effect, edits.brightness, edits.contrast, edits.saturation,
    edits.rotate, edits.flip, edits.crop, edits.aspectRatio,
    effectPreviewStyle, aspectRatioValues, videoRef, canvasRef]);

  // Sync playback rate
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = edits.speed;
  }, [edits.speed, videoRef]);

  const toggleFullscreen = useCallback(async () => {
    const container = previewRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await container.requestFullscreen();
    }
  }, [previewRef]);

  return (
    <div
      ref={previewRef as React.RefObject<HTMLDivElement>}
      className={cn(
        'relative overflow-hidden bg-black rounded-2xl shadow-2xl',
        edits.aspectRatio === '9:16' ? 'aspect-[9/16] max-h-[500px] mx-auto' :
        edits.aspectRatio === '4:3' ? 'aspect-[4/3]' :
        edits.aspectRatio === '1:1' ? 'aspect-square' :
        'aspect-video'
      )}
    >
      {videoUrl ? (
        <>
          <video
            ref={videoRef as React.RefObject<HTMLVideoElement>}
            src={videoUrl}
            className="hidden"
            controls={false}
            onLoadedMetadata={(e) => onLoadedMetadata(e.currentTarget.duration || 0)}
            onTimeUpdate={onTimeUpdate}
            onSeeked={onSeeked}
            onPlay={() => { onPlayStateChange(true); }}
            onPause={() => { onPlayStateChange(false); }}
            muted={edits.muteOriginal}
          />
          <canvas ref={canvasRef as React.RefObject<HTMLCanvasElement>} className="absolute inset-0 h-full w-full object-contain" />
          <canvas ref={fabricCanvasRef as React.RefObject<HTMLCanvasElement>} />

          {/* Controls overlay */}
          <div className="absolute inset-x-0 bottom-0 z-20 transition-opacity duration-200 pointer-events-none opacity-100 hover:opacity-100 group">
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 px-3 pb-2 pointer-events-auto">
              <input
                type="range"
                min={trimRange[0]}
                max={trimRange[1] || duration || 1}
                step={0.1}
                value={Math.min(playhead, trimRange[1] || duration || 1)}
                onChange={(e) => onScrub(Number(e.target.value))}
                className="w-full accent-primary-500 h-1 mb-1"
              />
              <div className="flex items-center justify-between gap-2 text-[11px] text-white/90">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={isPlaying ? onPause : onPlay}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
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
                  <span className="font-medium">{formatTime(playhead)} / {formatTime(trimRange[1] || duration)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onMuteToggle}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                  >
                    {edits.muteOriginal ? (
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 5L6 9H3v6h3l5 4V5z" />
                        <path d="M23 9l-6 6M17 9l6 6" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 5L6 9H3v6h3l5 4V5z" />
                        <path d="M15 9a5 5 0 010 6" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm text-white/50">
          Preview üçün video seçin
        </div>
      )}
    </div>
  );
}
