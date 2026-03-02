import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * HLS Quality Variant
 */
export interface HlsVariant {
  name: string;
  resolution: string;
  bandwidth: number; // bits per second
  width: number;
  height: number;
}

/**
 * HLS Generation Result
 */
export interface HlsResult {
  masterPlaylistPath: string;
  variants: {
    quality: string;
    playlistPath: string;
    segmentPaths: string[];
    bandwidth: number;
    resolution: string;
  }[];
  outputDir: string;
  segmentDuration: number;
}

/**
 * Standard HLS quality variants for adaptive streaming
 */
const HLS_VARIANTS: HlsVariant[] = [
  { name: '1080p', resolution: '1920x1080', bandwidth: 5000000, width: 1920, height: 1080 },
  { name: '720p', resolution: '1280x720', bandwidth: 2500000, width: 1280, height: 720 },
  { name: '480p', resolution: '854x480', bandwidth: 1000000, width: 854, height: 480 },
  { name: '360p', resolution: '640x360', bandwidth: 600000, width: 640, height: 360 },
];

/**
 * HLS Generator Service
 *
 * Generates HTTP Live Streaming (HLS) segments and playlists for adaptive bitrate streaming.
 *
 * Output structure:
 * hls/
 * ├── master.m3u8          # Master playlist with all variants
 * ├── 1080p/
 * │   ├── playlist.m3u8    # Variant playlist
 * │   ├── segment_000.ts   # Video segments
 * │   ├── segment_001.ts
 * │   └── ...
 * ├── 720p/
 * ├── 480p/
 * └── 360p/
 */
@Injectable()
export class HlsGeneratorService {
  private readonly logger = new Logger(HlsGeneratorService.name);

  /**
   * Generate HLS stream from video file
   * @param inputPath - Path to source video
   * @param outputDir - Directory for HLS output (optional)
   * @param segmentDuration - Segment duration in seconds (default 4)
   */
  async generateHls(
    inputPath: string,
    outputDir?: string,
    segmentDuration: number = 4,
  ): Promise<HlsResult> {
    // Get source video metadata
    const metadata = await this.getVideoMetadata(inputPath);
    this.logger.log(`Generating HLS for ${metadata.width}x${metadata.height} video`);

    // Create output directory
    const hlsDir = outputDir || (await fs.mkdtemp(path.join(os.tmpdir(), 'hls-')));
    await fs.mkdir(hlsDir, { recursive: true });

    // Filter variants based on source resolution
    const applicableVariants = HLS_VARIANTS.filter(
      (v) => v.width <= metadata.width && v.height <= metadata.height,
    );

    // Always include at least 360p
    if (applicableVariants.length === 0) {
      applicableVariants.push(HLS_VARIANTS[HLS_VARIANTS.length - 1]);
    }

    this.logger.log(`Generating ${applicableVariants.length} HLS variants`);

    // Generate each variant
    const variants: HlsResult['variants'] = [];

    for (const variant of applicableVariants) {
      try {
        const variantDir = path.join(hlsDir, variant.name);
        await fs.mkdir(variantDir, { recursive: true });

        const playlistPath = path.join(variantDir, 'playlist.m3u8');
        const segmentPattern = path.join(variantDir, 'segment_%03d.ts');

        await this.generateVariant(
          inputPath,
          playlistPath,
          segmentPattern,
          variant,
          segmentDuration,
        );

        // Get list of generated segments
        const files = await fs.readdir(variantDir);
        const segmentPaths = files
          .filter((f) => f.endsWith('.ts'))
          .sort()
          .map((f) => path.join(variantDir, f));

        variants.push({
          quality: variant.name,
          playlistPath,
          segmentPaths,
          bandwidth: variant.bandwidth,
          resolution: variant.resolution,
        });

        this.logger.log(
          `✅ Generated HLS variant: ${variant.name} (${segmentPaths.length} segments)`,
        );
      } catch (error: unknown) {
        this.logger.error(`Failed to generate ${variant.name}: ${getErrorMessage(error)}`);
      }
    }

    // Generate master playlist
    const masterPlaylistPath = path.join(hlsDir, 'master.m3u8');
    await this.generateMasterPlaylist(masterPlaylistPath, variants);

    return {
      masterPlaylistPath,
      variants,
      outputDir: hlsDir,
      segmentDuration,
    };
  }

  /**
   * Generate a single HLS variant
   */
  private async generateVariant(
    inputPath: string,
    playlistPath: string,
    segmentPattern: string,
    variant: HlsVariant,
    segmentDuration: number,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const bitrate = Math.floor(variant.bandwidth / 1000);
      const audioBitrate = bitrate > 2000 ? 192 : bitrate > 1000 ? 128 : 96;

      ffmpeg(inputPath)
        .outputOptions([
          // Video codec
          '-c:v',
          'libx264',
          '-profile:v',
          'high',
          '-level',
          '4.1',
          '-preset',
          'medium',
          '-crf',
          '22',
          `-maxrate`,
          `${bitrate}k`,
          `-bufsize`,
          `${bitrate * 2}k`,

          // Scale
          `-vf`,
          `scale=${variant.width}:${variant.height}:force_original_aspect_ratio=decrease,pad=${variant.width}:${variant.height}:(ow-iw)/2:(oh-ih)/2`,

          // Audio codec
          '-c:a',
          'aac',
          '-b:a',
          `${audioBitrate}k`,
          '-ac',
          '2',

          // HLS specific options
          '-f',
          'hls',
          '-hls_time',
          segmentDuration.toString(),
          '-hls_list_size',
          '0', // Include all segments in playlist
          '-hls_segment_type',
          'mpegts',
          '-hls_segment_filename',
          segmentPattern,
          '-hls_playlist_type',
          'vod',

          // Compatibility
          '-pix_fmt',
          'yuv420p',
        ])
        .output(playlistPath)
        .on('start', (cmd) => {
          this.logger.debug(`HLS ${variant.name}: ${cmd.substring(0, 200)}...`);
        })
        .on('end', () => resolve())
        .on('error', (err) => reject(new Error(`HLS generation failed: ${getErrorMessage(err)}`)))
        .run();
    });
  }

  /**
   * Generate master playlist that references all variants
   */
  private async generateMasterPlaylist(
    masterPath: string,
    variants: HlsResult['variants'],
  ): Promise<void> {
    const lines = ['#EXTM3U', '#EXT-X-VERSION:3', ''];

    for (const variant of variants) {
      const [width, height] = variant.resolution.split('x');
      lines.push(
        `#EXT-X-STREAM-INF:BANDWIDTH=${variant.bandwidth},RESOLUTION=${variant.resolution},NAME="${variant.quality}"`,
        `${variant.quality}/playlist.m3u8`,
        '',
      );
    }

    await fs.writeFile(masterPath, lines.join('\n'), 'utf-8');
    this.logger.log(`✅ Generated master playlist with ${variants.length} variants`);
  }

  /**
   * Get video metadata
   */
  private async getVideoMetadata(videoPath: string): Promise<{
    duration: number;
    width: number;
    height: number;
  }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`FFprobe failed: ${getErrorMessage(err)}`));
          return;
        }

        const videoStream = metadata.streams.find((s) => s.codec_type === 'video');

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream?.width || 0,
          height: videoStream?.height || 0,
        });
      });
    });
  }

  /**
   * Clean up HLS output directory
   */
  async cleanup(result: HlsResult): Promise<void> {
    try {
      await fs.rm(result.outputDir, { recursive: true, force: true });
    } catch {}
  }

  /**
   * Get total size of HLS output
   */
  async getHlsSize(result: HlsResult): Promise<number> {
    let totalSize = 0;

    for (const variant of result.variants) {
      for (const segmentPath of variant.segmentPaths) {
        try {
          const stats = await fs.stat(segmentPath);
          totalSize += stats.size;
        } catch {}
      }
    }

    return totalSize;
  }
}
