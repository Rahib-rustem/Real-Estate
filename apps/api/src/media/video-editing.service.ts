import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

/**
 * Video Edit Options - matches frontend VideoEdits interface
 */
export interface VideoEditOptions {
  // Basic editing
  trimStart?: number;      // Start time in seconds
  trimEnd?: number;        // End time in seconds

  // Visual effects
  effect?: VideoEffect;    // Preset visual effect
  brightness?: number;     // -1 to 1 (0 = no change)
  contrast?: number;       // 0 to 2 (1 = no change)
  saturation?: number;     // 0 to 2 (1 = no change)

  // Text overlay
  overlayText?: string;    // Text to overlay on video
  textPosition?: VideoTextPosition;
  textStyle?: VideoTextStyle;

  // Audio
  muteOriginal?: boolean;  // Mute original audio
  musicPath?: string;      // Path to music file to mix in
  musicVolume?: number;    // Music volume (0-1)

  // Transform
  rotate?: VideoRotation;  // Rotation angle
  flip?: VideoFlip;        // Flip direction
  speed?: number;          // Playback speed (0.25 to 4, 1 = normal)

  // Crop/Aspect ratio
  crop?: {
    x: number;             // X offset (percentage 0-100)
    y: number;             // Y offset (percentage 0-100)
    width: number;         // Width (percentage 0-100)
    height: number;        // Height (percentage 0-100)
  };
  aspectRatio?: VideoAspectRatio;  // Force aspect ratio

  // Watermark
  watermark?: {
    imagePath: string;     // Path to watermark image
    position: VideoTextPosition;
    opacity?: number;      // 0-1 (default 0.7)
    scale?: number;        // Scale factor (default 0.15)
  };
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
const EFFECT_FILTERS: Record<VideoEffect, string> = {
  none: '',
  cinematic: 'eq=contrast=1.12:saturation=1.15:brightness=-0.03',
  warm: 'colorbalance=rs=0.1:gs=0.05:bs=-0.05,eq=saturation=1.12:contrast=1.05',
  cool: 'colorbalance=rs=-0.1:gs=0:bs=0.1,eq=saturation=1.1',
  bw: 'hue=s=0',
  vintage: 'curves=vintage,eq=contrast=0.9:saturation=0.9',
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
  'center': { x: '(w-text_w)/2', y: '(h-text_h)/2' },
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
  'original': null,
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
   * Apply edits to a video file
   * @param inputPath - Path to input video (local or S3 URL)
   * @param options - Edit options
   * @returns Path to edited video file
   */
  async applyEdits(
    inputPath: string,
    options: VideoEditOptions,
  ): Promise<string> {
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
   * Process video with FFmpeg
   */
  private async processVideo(
    inputPath: string,
    outputPath: string,
    options: VideoEditOptions,
    tempDir: string,
  ): Promise<void> {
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

      // 7. Watermark overlay
      if (options.watermark?.imagePath) {
        const watermarkFilter = this.buildWatermarkFilter(options.watermark);
        if (watermarkFilter) videoFilters.push(watermarkFilter);
        // Add watermark as input
        command = command.input(options.watermark.imagePath);
      }

      // 8. Text overlay (last, on top of everything)
      if (options.overlayText && options.overlayText.trim()) {
        const textFilter = this.buildTextOverlayFilter(
          options.overlayText,
          options.textPosition || 'bottom-center',
          options.textStyle || 'subtitle',
        );
        videoFilters.push(textFilter);
      }

      // Apply trimming
      if (options.trimStart && options.trimStart > 0) {
        command = command.setStartTime(options.trimStart);
      }

      if (options.trimEnd && options.trimEnd > 0) {
        const duration = options.trimEnd - (options.trimStart || 0);
        if (duration > 0) {
          command = command.setDuration(duration);
        }
      }

      // Apply video filters
      if (videoFilters.length > 0) {
        command = command.videoFilters(videoFilters);
      }

      // Handle audio
      if (options.muteOriginal) {
        if (options.musicPath) {
          // Replace audio with music
          command = command
            .input(options.musicPath)
            .complexFilter([
              `[1:a]volume=${options.musicVolume || 0.8}[music]`,
            ])
            .outputOptions(['-map', '0:v', '-map', '[music]', '-shortest']);
        } else {
          // Just mute
          command = command.noAudio();
        }
      } else if (options.musicPath) {
        // Mix original audio with music
        const musicVol = options.musicVolume || 0.5;
        command = command
          .input(options.musicPath)
          .complexFilter([
            `[0:a]volume=1[orig]`,
            `[1:a]volume=${musicVol}[music]`,
            `[orig][music]amix=inputs=2:duration=shortest[aout]`,
          ])
          .outputOptions(['-map', '0:v', '-map', '[aout]']);
      } else if (audioFilters.length > 0) {
        // Apply audio filters (e.g., speed change)
        command = command.audioFilters(audioFilters);
      }

      // Output settings for web-optimized video
      command
        .outputOptions([
          '-c:v', 'libx264',           // H.264 codec
          '-preset', 'medium',          // Encoding speed/quality balance
          '-crf', '23',                 // Quality (18-28, lower = better)
          '-c:a', 'aac',                // AAC audio
          '-b:a', '128k',               // Audio bitrate
          '-movflags', '+faststart',    // Enable streaming
          '-pix_fmt', 'yuv420p',        // Compatibility
        ])
        .output(outputPath)
        .on('start', (cmd) => {
          this.logger.debug(`FFmpeg command: ${cmd}`);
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
          this.logger.error(`FFmpeg error: ${err.message}`);
          reject(new Error(`Video processing failed: ${err.message}`));
        })
        .run();
    });
  }

  /**
   * Build crop filter
   */
  private buildCropFilter(crop: NonNullable<VideoEditOptions['crop']>): string {
    // Convert percentages to FFmpeg crop syntax
    // crop=out_w:out_h:x:y where values are in pixels or expressions
    return `crop=iw*${crop.width / 100}:ih*${crop.height / 100}:iw*${crop.x / 100}:ih*${crop.y / 100}`;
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
   */
  private buildWatermarkFilter(watermark: NonNullable<VideoEditOptions['watermark']>): string {
    const pos = TEXT_POSITIONS[watermark.position];
    const opacity = watermark.opacity ?? 0.7;
    const scale = watermark.scale ?? 0.15;

    // Scale watermark to percentage of video width, then overlay with opacity
    return `[1:v]scale=iw*${scale}:-1,format=rgba,colorchannelmixer=aa=${opacity}[wm];[0:v][wm]overlay=${pos.x}:${pos.y}`;
  }

  /**
   * Build FFmpeg drawtext filter for text overlay
   */
  private buildTextOverlayFilter(
    text: string,
    position: VideoTextPosition,
    style: VideoTextStyle,
  ): string {
    const pos = TEXT_POSITIONS[position];
    const fontSize = TEXT_STYLES[style];

    // Escape special characters for FFmpeg
    const escapedText = text
      .replace(/'/g, "'\\''")
      .replace(/:/g, '\\:')
      .replace(/\\/g, '\\\\');

    return [
      'drawtext=',
      `text='${escapedText}'`,
      `fontsize=${fontSize}`,
      'fontcolor=white',
      `x=${pos.x}`,
      `y=${pos.y}`,
      'shadowcolor=black@0.5',
      'shadowx=2',
      'shadowy=2',
      'box=1',
      'boxcolor=black@0.4',
      'boxborderw=10',
    ].join(':');
  }

  /**
   * Get video duration in seconds
   */
  async getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video duration: ${err.message}`));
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
          reject(new Error(`Failed to get video metadata: ${err.message}`));
          return;
        }

        const videoStream = metadata.streams.find(s => s.codec_type === 'video');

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
