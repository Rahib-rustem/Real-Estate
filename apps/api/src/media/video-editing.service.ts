import { Injectable, Logger } from '@nestjs/common';
import ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import { getErrorMessage } from '../common/types/errors.types';
import { OverlayElementDto } from './dto/video-edits.dto';

/**
 * Video Edit Options - matches frontend VideoEdits interface
 */
export interface VideoEditOptions {
  // Basic editing
  trimStart?: number; // Start time in seconds
  trimEnd?: number; // End time in seconds

  // Visual effects
  effect?: VideoEffect; // Preset visual effect
  brightness?: number; // -1 to 1 (0 = no change)
  contrast?: number; // 0 to 2 (1 = no change)
  saturation?: number; // 0 to 2 (1 = no change)

  // Text overlay
  overlayText?: string; // Text to overlay on video
  textPosition?: VideoTextPosition;
  textStyle?: VideoTextStyle;
  textColor?: string; // CSS color name (default: 'white')

  // Audio
  muteOriginal?: boolean; // Mute original audio
  musicPath?: string; // Path to music file to mix in
  musicUrl?: string; // URL to music file (FFmpeg fetches directly)
  musicVolume?: number; // Music volume (0-1)
  addMusic?: boolean; // If true, use random track from config (resolved by processor)

  // Transform
  rotate?: VideoRotation; // Rotation angle
  flip?: VideoFlip; // Flip direction
  speed?: number; // Playback speed (0.25 to 4, 1 = normal)

  // Crop/Aspect ratio
  crop?: {
    x: number; // X offset (percentage 0-100)
    y: number; // Y offset (percentage 0-100)
    width: number; // Width (percentage 0-100)
    height: number; // Height (percentage 0-100)
  };
  aspectRatio?: VideoAspectRatio; // Force aspect ratio

  // Watermark
  watermark?: {
    imagePath: string; // Path to watermark image
    position: VideoTextPosition;
    opacity?: number; // 0-1 (default 0.7)
    scale?: number; // Scale factor (default 0.15)
  };

  // Rich overlay elements (text, drawing, icons)
  overlayElements?: OverlayElementDto[];
  // Canvas dimensions from frontend (for scaling overlay coordinates to video resolution)
  overlayCanvasWidth?: number;
  overlayCanvasHeight?: number;
}

export type VideoRotation = 0 | 90 | 180 | 270;
export type VideoFlip = 'none' | 'horizontal' | 'vertical' | 'both';
export type VideoAspectRatio = '16:9' | '9:16' | '4:3' | '1:1' | 'original';

export type VideoEffect =
  | 'none'
  | 'cinematic'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vintage'
  | 'vibrant'
  | 'soft';

export type VideoTextPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type VideoTextStyle = 'title' | 'subtitle' | 'caption';

/**
 * FFmpeg filter strings for each effect
 */
// Use eq/hue filters only - colorbalance/curves require RGB or have compatibility issues
const EFFECT_FILTERS: Record<VideoEffect, string> = {
  none: '',
  cinematic: 'eq=contrast=1.12:saturation=1.15:brightness=-0.03',
  warm: 'eq=saturation=1.12:contrast=1.05:brightness=0.02',
  cool: 'eq=saturation=1.1:brightness=-0.02',
  bw: 'hue=s=0',
  vintage: 'eq=contrast=0.9:saturation=0.9:brightness=0.05',
  vibrant: 'eq=saturation=1.4:contrast=1.12',
  soft: 'eq=contrast=0.95:brightness=0.05:saturation=1.05',
};

/**
 * Text position coordinates for FFmpeg drawtext filter
 */
const TEXT_POSITIONS: Record<VideoTextPosition, { x: string; y: string }> = {
  'top-left': { x: '20', y: '20' },
  'top-center': { x: '(w-text_w)/2', y: '20' },
  'top-right': { x: 'w-text_w-20', y: '20' },
  center: { x: '(w-text_w)/2', y: '(h-text_h)/2' },
  'bottom-left': { x: '20', y: 'h-text_h-20' },
  'bottom-center': { x: '(w-text_w)/2', y: 'h-text_h-20' },
  'bottom-right': { x: 'w-text_w-20', y: 'h-text_h-20' },
};

/**
 * Font sizes for text styles
 */
const TEXT_STYLES: Record<VideoTextStyle, number> = {
  title: 48,
  subtitle: 32,
  caption: 24,
};

/**
 * Aspect ratio dimensions
 */
const ASPECT_RATIOS: Record<VideoAspectRatio, { w: number; h: number } | null> = {
  '16:9': { w: 16, h: 9 },
  '9:16': { w: 9, h: 16 },
  '4:3': { w: 4, h: 3 },
  '1:1': { w: 1, h: 1 },
  original: null,
};

/**
 * Video Editing Service
 *
 * Applies edits to uploaded videos using FFmpeg:
 * - Trimming (start/end)
 * - Visual effects (cinematic, warm, cool, etc.)
 * - Custom brightness/contrast/saturation
 * - Text overlays with positioning
 * - Audio muting and music mixing
 * - Speed control
 * - Rotation and flipping
 * - Cropping and aspect ratio
 * - Watermark overlay
 */
@Injectable()
export class VideoEditingService {
  private readonly logger = new Logger(VideoEditingService.name);

  /**
   * Download Twemoji SVG from CDN, cached in /tmp.
   */
  private async downloadTwemojiSvg(unified: string): Promise<string | null> {
    const cachePath = path.join(os.tmpdir(), `twemoji-${unified}.svg`);
    try {
      await fs.access(cachePath);
      return cachePath; // Already cached
    } catch {
      // Not cached, download
    }

    const url = `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${unified}.svg`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        this.logger.warn(`Failed to download Twemoji SVG for ${unified}: ${response.status}`);
        return null;
      }
      const svgContent = await response.text();
      await fs.writeFile(cachePath, svgContent, 'utf-8');
      return cachePath;
    } catch (error) {
      this.logger.warn(`Failed to fetch Twemoji SVG for ${unified}: ${error}`);
      return null;
    }
  }

  /**
   * Validate that a music URL is reachable (HEAD request).
   * Returns true if the URL is accessible, false otherwise.
   */
  async validateMusicUrl(url: string): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!response.ok) {
        this.logger.warn(`Music URL not reachable (${response.status}): ${url}`);
        return false;
      }
      return true;
    } catch (error: unknown) {
      this.logger.warn(`Music URL validation failed: ${url} - ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Apply edits to a video file
   * @param inputPath - Path to input video (local or S3 URL)
   * @param options - Edit options
   * @returns Path to edited video file
   */
  async applyEdits(inputPath: string, options: VideoEditOptions): Promise<string> {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'video-edit-'));
    const outputPath = path.join(tempDir, `edited-${uuidv4()}.mp4`);

    this.logger.log(`🎬 Starting video edit: ${JSON.stringify(options)}`);

    try {
      await this.processVideo(inputPath, outputPath, options, tempDir);
      this.logger.log(`✅ Video edit complete: ${outputPath}`);
      return outputPath;
    } catch (error) {
      // Clean up on error
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch {}
      throw error;
    }
  }

  /**
   * Check if video has audio stream (for mix vs replace logic)
   */
  private async hasAudioStream(videoPath: string): Promise<boolean> {
    return new Promise((resolve) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          resolve(false);
          return;
        }
        const hasAudio = metadata.streams?.some((s: { codec_type?: string }) => s.codec_type === 'audio') ?? false;
        resolve(hasAudio);
      });
    });
  }

  /**
   * Process video with FFmpeg
   */
  private async processVideo(
    inputPath: string,
    outputPath: string,
    options: VideoEditOptions,
    tempDir: string,
  ): Promise<void> {
    // Create overlay PNG: rich elements (new) or legacy single text
    let overlayPngPath: string | null = null;
    if (options.overlayElements && options.overlayElements.length > 0) {
      // New: composite overlay from all elements
      overlayPngPath = path.join(tempDir, 'overlay.png');
      const metadata = await this.getVideoMetadata(inputPath);
      await this.createCompositeOverlayPng(
        overlayPngPath,
        options.overlayElements,
        metadata.width,
        metadata.height,
        options.overlayCanvasWidth,
        options.overlayCanvasHeight,
      );
      // Verify overlay PNG was created with content
      try {
        const overlayStats = require('fs').statSync(overlayPngPath);
        this.logger.log(
          `🎨 Overlay PNG: ${overlayStats.size} bytes, ${options.overlayElements.length} elements`,
        );
      } catch {}
    } else if (options.overlayText?.trim()) {
      // Legacy: single text overlay (backward compat)
      overlayPngPath = path.join(tempDir, 'overlay.png');
      await this.createTextOverlayPng(
        overlayPngPath,
        options.overlayText.trim(),
        options.textPosition || 'bottom-center',
        options.textStyle || 'subtitle',
        options.textColor || 'white',
      );
    }

    // When mixing original + music, video must have audio - else use music-only
    const musicInput = options.musicPath || options.musicUrl;
    let useMusicOnly = options.muteOriginal;
    if (musicInput && !options.muteOriginal) {
      const hasAudio = await this.hasAudioStream(inputPath);
      if (!hasAudio) {
        useMusicOnly = true;
        this.logger.debug('Video has no audio stream, using music-only');
      }
    }

    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);

      // Build video filters
      const videoFilters: string[] = [];
      const audioFilters: string[] = [];

      // 1. Crop filter (must be first)
      if (options.crop) {
        const cropFilter = this.buildCropFilter(options.crop);
        if (cropFilter) videoFilters.push(cropFilter);
      }

      // 2. Aspect ratio (after crop)
      if (options.aspectRatio && options.aspectRatio !== 'original') {
        const aspectFilter = this.buildAspectRatioFilter(options.aspectRatio);
        if (aspectFilter) videoFilters.push(aspectFilter);
      }

      // 3. Rotation and flip
      if (options.rotate) {
        const rotateFilter = this.buildRotateFilter(options.rotate);
        if (rotateFilter) videoFilters.push(rotateFilter);
      }

      if (options.flip && options.flip !== 'none') {
        const flipFilter = this.buildFlipFilter(options.flip);
        if (flipFilter) videoFilters.push(flipFilter);
      }

      // 4. Effect filter (preset)
      if (options.effect && options.effect !== 'none') {
        const effectFilter = EFFECT_FILTERS[options.effect];
        if (effectFilter) {
          videoFilters.push(effectFilter);
        }
      }

      // 5. Custom brightness/contrast/saturation (overrides effect if both specified)
      const hasCustomAdjustments =
        options.brightness !== undefined ||
        options.contrast !== undefined ||
        options.saturation !== undefined;

      if (hasCustomAdjustments) {
        const adjustFilter = this.buildAdjustmentFilter(
          options.brightness,
          options.contrast,
          options.saturation,
        );
        if (adjustFilter) videoFilters.push(adjustFilter);
      }

      // 6. Speed control
      if (options.speed && options.speed !== 1) {
        const speedFilter = this.buildSpeedFilter(options.speed);
        if (speedFilter.video) videoFilters.push(speedFilter.video);
        if (speedFilter.audio) audioFilters.push(speedFilter.audio);
      }

      // Apply trimming BEFORE adding overlay/watermark inputs
      // IMPORTANT: setStartTime() = seekInput() which applies -ss to the LAST added input.
      // If called after overlay PNG input, -ss would seek into the PNG (skipping it entirely).
      // So we apply it here while _currentInput is still the video (input 0).
      if (options.trimStart && options.trimStart > 0) {
        command = command.setStartTime(options.trimStart);
      }

      if (options.trimEnd && options.trimEnd > 0) {
        const duration = options.trimEnd - (options.trimStart || 0);
        if (duration > 0) {
          command = command.setDuration(duration);
        }
      }

      // 7. Watermark overlay (add input; filter applied in complex chain below)
      if (options.watermark?.imagePath) {
        command = command.input(options.watermark.imagePath);
      }

      // 8. Overlay PNG input (rich overlayElements or legacy text overlay)
      if (overlayPngPath) {
        command = command.input(overlayPngPath);
      }

      // Handle audio - musicPath (local) or musicUrl (FFmpeg fetches from URL)
      // Use complexFilter when we have music OR overlay (overlay needs 2 inputs)
      const hasWatermark = !!options.watermark?.imagePath;
      const hasOverlay = !!overlayPngPath;
      const useComplexFilter = !!musicInput || hasOverlay;

      if (useComplexFilter) {
        // Build video chain: 0=video, 1=watermark?, 2=overlay?, 3=music?
        const overlayInputIdx = 1 + (hasWatermark ? 1 : 0);
        const musicInputIdx = 1 + (hasWatermark ? 1 : 0) + (hasOverlay ? 1 : 0);

        let mainLabel = '[v0]';
        let videoChain =
          videoFilters.length > 0
            ? `[0:v]${videoFilters.join(',')}[v0]`
            : '[0:v]format=yuv420p[v0]';

        if (hasWatermark) {
          const wm = this.buildWatermarkFilter(options.watermark!, '[v0]');
          videoChain += `;${wm}`;
          mainLabel = '[v]'; // watermark outputs [v]
        }

        if (hasOverlay) {
          // For composite overlayElements PNG (full-frame, already positioned), use 0:0.
          // For legacy single text overlay, use the text position.
          const isCompositeOverlay = options.overlayElements && options.overlayElements.length > 0;
          const overlayPosition = isCompositeOverlay
            ? 'overlay=0:0'
            : this.buildOverlayFilter(options.textPosition || 'bottom-center');
          videoChain += `;${mainLabel}[${overlayInputIdx}:v]${overlayPosition}[v]`;
        } else {
          videoChain = videoChain.replace(mainLabel, '[v]');
        }

        const complexFilters: string[] = [videoChain];

        if (musicInput) {
          if (useMusicOnly) {
            complexFilters.push(`[${musicInputIdx}:a]volume=${options.musicVolume || 0.8}[music]`);
            command = command
              .input(musicInput)
              .complexFilter(complexFilters)
              .outputOptions(['-map', '[v]', '-map', '[music]', '-shortest']);
          } else {
            const musicVol = options.musicVolume || 0.5;
            complexFilters.push(`[0:a]volume=1[orig]`);
            complexFilters.push(`[${musicInputIdx}:a]volume=${musicVol}[music]`);
            complexFilters.push(`[orig][music]amix=inputs=2:duration=shortest[aout]`);
            command = command
              .input(musicInput)
              .complexFilter(complexFilters)
              .outputOptions(['-map', '[v]', '-map', '[aout]']);
          }
        } else {
          command = command.complexFilter(complexFilters).outputOptions(['-map', '[v]']);
          if (options.muteOriginal) {
            command = command.outputOptions(['-an']);
          } else {
            command = command.outputOptions(['-map', '0:a?']);
          }
        }
      } else {
        // No music - use standard videoFilters and noAudio or audioFilters
        if (videoFilters.length > 0) {
          command = command.videoFilters(videoFilters);
        }
        if (options.muteOriginal) {
          command = command.noAudio();
        } else if (audioFilters.length > 0) {
          command = command.audioFilters(audioFilters);
        }
      }

      // Output settings for web-optimized video
      const outputOpts: string[] = [
        '-c:v',
        'libx264', // H.264 codec
        '-preset',
        'medium', // Encoding speed/quality balance
        '-crf',
        '23', // Quality (18-28, lower = better)
        '-movflags',
        '+faststart', // Enable streaming
        '-pix_fmt',
        'yuv420p', // Compatibility
      ];

      // Only add audio codec options when audio is NOT muted
      // Adding -c:a/-b:a together with -an (noAudio) causes FFmpeg to produce corrupted output
      const isMuted = options.muteOriginal && !musicInput;
      if (!isMuted) {
        outputOpts.push('-c:a', 'aac', '-b:a', '128k');
      }

      command
        .outputOptions(outputOpts)
        .output(outputPath)
        .on('start', (cmd) => {
          this.logger.debug(`FFmpeg command: ${cmd}`);
          (command as { _lastCmd?: string })._lastCmd = cmd; // Store for error logging
        })
        .on('progress', (progress) => {
          if (progress.percent) {
            this.logger.debug(`Processing: ${Math.round(progress.percent)}%`);
          }
        })
        .on('end', () => {
          resolve();
        })
        .on('error', (err) => {
          const fullCmd = (command as { _lastCmd?: string })._lastCmd;
          this.logger.error(`FFmpeg error: ${getErrorMessage(err)}`);
          if (fullCmd) {
            try {
              require('fs').appendFileSync(
                require('path').join(process.cwd(), 'video-debug.log'),
                `${new Date().toISOString()} [FFmpeg] Full command:\n${fullCmd}\n\n`,
              );
            } catch {}
          }
          reject(new Error(`Video processing failed: ${getErrorMessage(err)}`));
        })
        .run();
    });
  }

  /**
   * Build crop filter
   */
  private buildCropFilter(crop: NonNullable<VideoEditOptions['crop']>): string {
    // Clamp to prevent FFmpeg errors (width+x and height+y must not exceed 100%)
    const x = Math.max(0, Math.min(100, crop.x));
    const y = Math.max(0, Math.min(100, crop.y));
    const width = Math.max(1, Math.min(crop.width, 100 - x));
    const height = Math.max(1, Math.min(crop.height, 100 - y));
    // Convert percentages to FFmpeg crop syntax
    // crop=out_w:out_h:x:y where values are in pixels or expressions
    return `crop=iw*${width / 100}:ih*${height / 100}:iw*${x / 100}:ih*${y / 100}`;
  }

  /**
   * Build aspect ratio filter (scale + pad to maintain aspect ratio)
   */
  private buildAspectRatioFilter(aspectRatio: VideoAspectRatio): string | null {
    const ratio = ASPECT_RATIOS[aspectRatio];
    if (!ratio) return null;

    // Scale to fit within aspect ratio, then pad to exact ratio
    return `scale='if(gt(a,${ratio.w}/${ratio.h}),min(iw,ih*${ratio.w}/${ratio.h}),-2)':'if(gt(a,${ratio.w}/${ratio.h}),-2,min(ih,iw*${ratio.h}/${ratio.w}))',pad='if(gt(a,${ratio.w}/${ratio.h}),iw,ih*${ratio.w}/${ratio.h})':'if(gt(a,${ratio.w}/${ratio.h}),iw*${ratio.h}/${ratio.w},ih)':(ow-iw)/2:(oh-ih)/2:black`;
  }

  /**
   * Build rotation filter
   */
  private buildRotateFilter(rotate: VideoRotation): string | null {
    switch (rotate) {
      case 90:
        return 'transpose=1'; // 90 clockwise
      case 180:
        return 'transpose=1,transpose=1'; // 180
      case 270:
        return 'transpose=2'; // 90 counter-clockwise
      default:
        return null;
    }
  }

  /**
   * Build flip filter
   */
  private buildFlipFilter(flip: VideoFlip): string | null {
    switch (flip) {
      case 'horizontal':
        return 'hflip';
      case 'vertical':
        return 'vflip';
      case 'both':
        return 'hflip,vflip';
      default:
        return null;
    }
  }

  /**
   * Build brightness/contrast/saturation adjustment filter
   */
  private buildAdjustmentFilter(
    brightness?: number,
    contrast?: number,
    saturation?: number,
  ): string | null {
    const parts: string[] = [];

    // Brightness: FFmpeg eq uses -1 to 1, we use the same
    if (brightness !== undefined && brightness !== 0) {
      parts.push(`brightness=${brightness}`);
    }

    // Contrast: FFmpeg eq uses 0 to 2 (1 = normal)
    if (contrast !== undefined && contrast !== 1) {
      parts.push(`contrast=${contrast}`);
    }

    // Saturation: FFmpeg eq uses 0 to 2 (1 = normal)
    if (saturation !== undefined && saturation !== 1) {
      parts.push(`saturation=${saturation}`);
    }

    if (parts.length === 0) return null;
    return `eq=${parts.join(':')}`;
  }

  /**
   * Build speed filter (affects both video and audio)
   */
  private buildSpeedFilter(speed: number): { video: string | null; audio: string | null } {
    // Clamp speed between 0.25 and 4
    const clampedSpeed = Math.max(0.25, Math.min(4, speed));

    // Video: setpts adjusts presentation timestamp
    // For 2x speed, we use setpts=0.5*PTS
    const videoPts = 1 / clampedSpeed;

    // Audio: atempo only supports 0.5 to 2, so chain if needed
    let audioFilter: string | null = null;
    if (clampedSpeed !== 1) {
      if (clampedSpeed >= 0.5 && clampedSpeed <= 2) {
        audioFilter = `atempo=${clampedSpeed}`;
      } else if (clampedSpeed < 0.5) {
        // Chain atempo filters for very slow speeds
        audioFilter = `atempo=0.5,atempo=${clampedSpeed / 0.5}`;
      } else {
        // Chain atempo filters for very fast speeds
        audioFilter = `atempo=2,atempo=${clampedSpeed / 2}`;
      }
    }

    return {
      video: clampedSpeed !== 1 ? `setpts=${videoPts}*PTS` : null,
      audio: audioFilter,
    };
  }

  /**
   * Build watermark overlay filter
   * @param mainLabel - Label for main video stream (e.g. [v0] when chained)
   */
  private buildWatermarkFilter(
    watermark: NonNullable<VideoEditOptions['watermark']>,
    mainLabel = '[0:v]',
  ): string {
    const pos = TEXT_POSITIONS[watermark.position];
    const opacity = watermark.opacity ?? 0.7;
    const scale = watermark.scale ?? 0.15;

    // Scale watermark to percentage of video width, then overlay with opacity
    return `[1:v]scale=iw*${scale}:-1,format=rgba,colorchannelmixer=aa=${opacity}[wm];${mainLabel}[wm]overlay=${pos.x}:${pos.y}[v]`;
  }

  /**
   * Create text overlay PNG using Sharp (SVG → PNG) - works without FFmpeg drawtext/libfreetype
   */
  private async createTextOverlayPng(
    outputPath: string,
    text: string,
    position: VideoTextPosition,
    style: VideoTextStyle,
    textColor: string = 'white',
  ): Promise<void> {
    const fontSize = TEXT_STYLES[style];
    const lines = text.split('\n');
    const lineHeight = fontSize * 1.3;
    const padding = 16;
    const width = 1200;
    const height = Math.ceil(lines.length * lineHeight + padding * 2);

    // SVG text alignment
    const textAnchor = position.includes('left')
      ? 'start'
      : position.includes('right')
        ? 'end'
        : 'middle';
    const fillColor = textColor.replace(/[^a-zA-Z0-9#]/g, '') || 'white';
    const content = lines
      .map((line, i) => {
        const y = padding + fontSize + i * lineHeight;
        const x =
          textAnchor === 'start' ? padding : textAnchor === 'end' ? width - padding : width / 2;
        const escaped = line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
        return `<text x="${x}" y="${y}" text-anchor="${textAnchor}" font-size="${fontSize}" font-family="Arial, sans-serif" fill="${fillColor}" stroke="black" stroke-width="2">${escaped}</text>`;
      })
      .join('\n');

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="none"/>
  ${content}
</svg>`;

    await sharp(Buffer.from(svg)).png().toFile(outputPath);
  }

  /**
   * Create composite overlay PNG from multiple rich overlay elements (text, drawing, icons).
   * Builds one SVG containing all elements, then renders to PNG via Sharp.
   *
   * Coordinates from the frontend are in two forms:
   * - x, y: percentage (0-100) of canvas position (from obj.left/obj.top)
   * - pathData: absolute canvas pixel coordinates (from fabric.js PencilBrush)
   * - fontSize, strokeWidth, scale: canvas pixel values
   *
   * We scale everything from canvas space → video space using scaleX/scaleY.
   */
  private async createCompositeOverlayPng(
    outputPath: string,
    elements: OverlayElementDto[],
    videoWidth: number,
    videoHeight: number,
    canvasWidth?: number,
    canvasHeight?: number,
  ): Promise<void> {
    const vw = videoWidth || 1280;
    const vh = videoHeight || 720;
    const cw = canvasWidth || 640;
    const ch = canvasHeight || 360;
    const scaleX = vw / cw;
    const scaleY = vh / ch;

    const svgElements: string[] = [];

    for (const el of elements) {
      // Convert percentage position to video pixels
      const px = (el.x / 100) * vw;
      const py = (el.y / 100) * vh;

      switch (el.type) {
        case 'text': {
          // Scale font size from canvas to video resolution
          const fontSize = Math.round((el.fontSize || 32) * scaleX);
          const fill = (el.color || '#ffffff').replace(/[^a-zA-Z0-9#]/g, '');
          const fontWeight = el.bold ? 'bold' : 'normal';
          const fontStyle = el.italic ? 'italic' : 'normal';
          const escaped = (el.text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
          const lines = escaped.split('\n');
          const lineHeight = fontSize * 1.3;
          for (let i = 0; i < lines.length; i++) {
            const ly = py + fontSize + i * lineHeight;
            svgElements.push(
              `<text x="${px}" y="${ly}" font-size="${fontSize}" font-family="Arial, sans-serif" ` +
                `font-weight="${fontWeight}" font-style="${fontStyle}" ` +
                `fill="${fill}" stroke="black" stroke-width="${Math.max(1, Math.round(scaleX))}" paint-order="stroke">${lines[i]}</text>`,
            );
          }
          break;
        }
        case 'drawing': {
          if (el.pathData) {
            const strokeColor = (el.strokeColor || '#ffffff').replace(/[^a-zA-Z0-9#]/g, '');
            // Scale stroke width from canvas to video resolution
            const strokeWidth = Math.round((el.strokeWidth || 4) * scaleX);
            // Path data is in absolute canvas coordinates.
            // Apply a scale transform to map canvas pixels → video pixels.
            // No translate needed — the path coordinates already encode position.
            svgElements.push(
              `<path d="${el.pathData}" fill="none" stroke="${strokeColor}" ` +
                `stroke-width="${el.strokeWidth || 4}" stroke-linecap="round" stroke-linejoin="round" ` +
                `transform="scale(${scaleX},${scaleY})"/>`,
            );
          }
          break;
        }
        case 'icon': {
          // Icon overlay type is deprecated in favor of emoji.
          // Keep basic support: render a placeholder if iconId is provided.
          this.logger.debug(`Icon overlay element skipped (deprecated): ${el.iconId}`);
          break;
        }
        case 'emoji': {
          if (el.emojiUnified) {
            const emojiSvgPath = await this.downloadTwemojiSvg(el.emojiUnified);
            if (emojiSvgPath) {
              const emojiSvg = await fs.readFile(emojiSvgPath, 'utf-8');
              // Extract the inner SVG content (paths, etc.) from the Twemoji SVG
              // Twemoji SVGs have viewBox="0 0 36 36"
              const emojiScale = (el.scale || 1) * scaleX;
              const emojiSize = Math.round(36 * emojiScale);
              // Use <image> to embed the SVG (Sharp supports this via rasterization)
              // Alternatively, embed as a nested SVG with the correct transform
              svgElements.push(
                `<image href="data:image/svg+xml;base64,${Buffer.from(emojiSvg).toString('base64')}" ` +
                  `x="${px}" y="${py}" width="${emojiSize}" height="${emojiSize}"/>`,
              );
            }
          }
          break;
        }
      }
    }

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}">
  <rect width="100%" height="100%" fill="none"/>
  ${svgElements.join('\n  ')}
</svg>`;

    this.logger.debug(`Composite overlay SVG (first 500 chars): ${svg.substring(0, 500)}`);

    await sharp(Buffer.from(svg)).png().toFile(outputPath);

    this.logger.debug(
      `Created composite overlay PNG: ${elements.length} elements, canvas=${cw}x${ch} → video=${vw}x${vh}, scale=${scaleX.toFixed(2)}x${scaleY.toFixed(2)}`,
    );
  }

  /**
   * Overlay position expressions for FFmpeg overlay filter (main_w, main_h, overlay_w, overlay_h)
   */
  private static OVERLAY_POSITIONS: Record<VideoTextPosition, string> = {
    'top-left': '20:20',
    'top-center': '(main_w-overlay_w)/2:20',
    'top-right': 'main_w-overlay_w-20:20',
    center: '(main_w-overlay_w)/2:(main_h-overlay_h)/2',
    'bottom-left': '20:main_h-overlay_h-20',
    'bottom-center': '(main_w-overlay_w)/2:main_h-overlay_h-20',
    'bottom-right': 'main_w-overlay_w-20:main_h-overlay_h-20',
  };

  /**
   * Build overlay filter for text PNG - returns filter that overlays [1:v] on main stream
   */
  private buildOverlayFilter(position: VideoTextPosition): string {
    const pos =
      VideoEditingService.OVERLAY_POSITIONS[position] ??
      VideoEditingService.OVERLAY_POSITIONS['bottom-center'];
    return `overlay=${pos}`;
  }

  /**
   * Get video duration in seconds
   */
  async getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video duration: ${getErrorMessage(err)}`));
          return;
        }
        resolve(metadata.format.duration || 0);
      });
    });
  }

  /**
   * Get video metadata
   */
  async getVideoMetadata(videoPath: string): Promise<{
    duration: number;
    width: number;
    height: number;
    codec: string;
    bitrate: number;
  }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video metadata: ${getErrorMessage(err)}`));
          return;
        }

        const videoStream = metadata.streams.find((s) => s.codec_type === 'video');

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream?.width || 0,
          height: videoStream?.height || 0,
          codec: videoStream?.codec_name || 'unknown',
          bitrate: metadata.format.bit_rate ? parseInt(String(metadata.format.bit_rate)) : 0,
        });
      });
    });
  }

  /**
   * Check if FFmpeg is available
   */
  async isAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      ffmpeg.getAvailableFormats((err) => {
        resolve(!err);
      });
    });
  }
}
