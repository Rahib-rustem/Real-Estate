import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * Video quality preset configurations
 */
export interface QualityPreset {
  name: string;
  width: number;
  height: number;
  bitrate: string; // Video bitrate (e.g., '2500k')
  audioBitrate: string; // Audio bitrate (e.g., '128k')
  crf: number; // Constant Rate Factor (18-28, lower = better)
}

/**
 * Standard quality presets for adaptive streaming
 */
export const QUALITY_PRESETS: QualityPreset[] = [
  { name: '1080p', width: 1920, height: 1080, bitrate: '5000k', audioBitrate: '192k', crf: 20 },
  { name: '720p', width: 1280, height: 720, bitrate: '2500k', audioBitrate: '128k', crf: 22 },
  { name: '480p', width: 854, height: 480, bitrate: '1000k', audioBitrate: '96k', crf: 24 },
  { name: '360p', width: 640, height: 360, bitrate: '600k', audioBitrate: '64k', crf: 26 },
];

/**
 * Transcoded video result
 */
export interface TranscodedVideo {
  quality: string;
  width: number;
  height: number;
  bitrate: string;
  path: string;
  size: number;
}

/**
 * Transcoding result with all variants
 */
export interface TranscodingResult {
  variants: TranscodedVideo[];
  originalDuration: number;
  originalWidth: number;
  originalHeight: number;
}

/**
 * Video Transcoding Service
 *
 * Generates multiple quality variants for adaptive bitrate streaming:
 * - 1080p (5 Mbps) - for high-speed connections
 * - 720p (2.5 Mbps) - standard HD
 * - 480p (1 Mbps) - mobile/slow connections
 * - 360p (600 kbps) - very slow connections
 *
 * Uses H.264 codec with AAC audio for maximum compatibility.
 */
@Injectable()
export class VideoTranscodingService {
  private readonly logger = new Logger(VideoTranscodingService.name);

  /**
   * Transcode video to multiple quality variants
   * @param inputPath - Path to source video
   * @param outputDir - Directory for output files (optional, uses temp if not provided)
   * @returns Transcoding result with all variants
   */
  async transcodeToVariants(inputPath: string, outputDir?: string): Promise<TranscodingResult> {
    // Get source video metadata
    const metadata = await this.getVideoMetadata(inputPath);
    this.logger.log(`Source video: ${metadata.width}x${metadata.height}, ${metadata.duration}s`);

    // Create output directory
    const targetDir = outputDir || (await fs.mkdtemp(path.join(os.tmpdir(), 'transcode-')));
    await fs.mkdir(targetDir, { recursive: true });

    // Filter presets based on source resolution (don't upscale)
    const applicablePresets = QUALITY_PRESETS.filter(
      (preset) => preset.width <= metadata.width && preset.height <= metadata.height,
    );

    // Always include at least 360p
    if (applicablePresets.length === 0) {
      applicablePresets.push(QUALITY_PRESETS[QUALITY_PRESETS.length - 1]); // 360p
    }

    this.logger.log(`Transcoding to ${applicablePresets.length} quality variants`);

    // Transcode each quality variant
    const variants: TranscodedVideo[] = [];

    for (const preset of applicablePresets) {
      try {
        const outputPath = path.join(targetDir, `video_${preset.name}.mp4`);
        await this.transcodeToQuality(inputPath, outputPath, preset);

        const stats = await fs.stat(outputPath);
        variants.push({
          quality: preset.name,
          width: preset.width,
          height: preset.height,
          bitrate: preset.bitrate,
          path: outputPath,
          size: stats.size,
        });

        this.logger.log(`✅ Transcoded ${preset.name}: ${(stats.size / 1024 / 1024).toFixed(2)}MB`);
      } catch (error: unknown) {
        this.logger.error(`Failed to transcode ${preset.name}: ${getErrorMessage(error)}`);
        // Continue with other qualities
      }
    }

    return {
      variants,
      originalDuration: metadata.duration,
      originalWidth: metadata.width,
      originalHeight: metadata.height,
    };
  }

  /**
   * Transcode video to a specific quality
   */
  private async transcodeToQuality(
    inputPath: string,
    outputPath: string,
    preset: QualityPreset,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          // Video codec settings
          '-c:v',
          'libx264',
          '-profile:v',
          'high',
          '-level',
          '4.1',
          '-preset',
          'medium',
          `-crf`,
          preset.crf.toString(),
          `-maxrate`,
          preset.bitrate,
          `-bufsize`,
          `${parseInt(preset.bitrate) * 2}k`,

          // Resolution and scaling
          `-vf`,
          `scale=${preset.width}:${preset.height}:force_original_aspect_ratio=decrease,pad=${preset.width}:${preset.height}:(ow-iw)/2:(oh-ih)/2`,

          // Audio codec settings
          '-c:a',
          'aac',
          '-b:a',
          preset.audioBitrate,
          '-ac',
          '2', // Stereo

          // MP4 optimization for streaming
          '-movflags',
          '+faststart',
          '-pix_fmt',
          'yuv420p',

          // Performance
          '-threads',
          '0', // Auto-detect
        ])
        .output(outputPath)
        .on('start', (cmd) => {
          this.logger.debug(`FFmpeg ${preset.name}: ${cmd}`);
        })
        .on('progress', (progress) => {
          if (progress.percent) {
            this.logger.debug(`${preset.name} progress: ${Math.round(progress.percent)}%`);
          }
        })
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`Transcode failed: ${getErrorMessage(err)}`)))
        .run();
    });
  }

  /**
   * Transcode to a single optimized web format
   * Use this for quick processing without multiple variants
   */
  async transcodeForWeb(
    inputPath: string,
    outputPath?: string,
    targetWidth: number = 1280,
  ): Promise<string> {
    const output = outputPath || path.join(os.tmpdir(), `web-${uuidv4()}.mp4`);

    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '23',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-movflags',
          '+faststart',
          '-pix_fmt',
          'yuv420p',
          `-vf`,
          `scale='min(${targetWidth},iw)':-2`,
        ])
        .output(output)
        .on('end', () => resolve(output))
        .on('error', (err) => reject(new Error(`Transcode failed: ${getErrorMessage(err)}`)))
        .run();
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
    fps: number;
  }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`FFprobe failed: ${getErrorMessage(err)}`));
          return;
        }

        const videoStream = metadata.streams.find((s) => s.codec_type === 'video');
        const fps = videoStream?.r_frame_rate
          ? eval(videoStream.r_frame_rate) // e.g., "30/1" -> 30
          : 30;

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream?.width || 0,
          height: videoStream?.height || 0,
          codec: videoStream?.codec_name || 'unknown',
          bitrate: metadata.format.bit_rate ? parseInt(String(metadata.format.bit_rate)) : 0,
          fps: typeof fps === 'number' ? fps : 30,
        });
      });
    });
  }

  /**
   * Check if transcoding would be beneficial
   * (e.g., source already optimized or too small)
   */
  async shouldTranscode(videoPath: string): Promise<{
    shouldTranscode: boolean;
    reason: string;
  }> {
    try {
      const metadata = await this.getVideoMetadata(videoPath);

      // Don't transcode very short videos
      if (metadata.duration < 3) {
        return { shouldTranscode: false, reason: 'Video too short (< 3s)' };
      }

      // Don't transcode if already optimal for web
      if (
        metadata.codec === 'h264' &&
        metadata.width <= 1920 &&
        metadata.bitrate > 0 &&
        metadata.bitrate < 6000000 // < 6 Mbps
      ) {
        return { shouldTranscode: false, reason: 'Already web-optimized' };
      }

      return { shouldTranscode: true, reason: 'Needs optimization' };
    } catch (error: unknown) {
      return { shouldTranscode: true, reason: `Metadata check failed: ${getErrorMessage(error)}` };
    }
  }

  /**
   * Clean up transcoded files
   */
  async cleanup(result: TranscodingResult): Promise<void> {
    for (const variant of result.variants) {
      try {
        if (fsSync.existsSync(variant.path)) {
          await fs.unlink(variant.path);
        }
      } catch {}
    }
  }
}
