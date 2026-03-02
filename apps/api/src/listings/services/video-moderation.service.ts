import { Injectable } from '@nestjs/common';
import { NSFWDetectionService } from './nsfw-detection.service';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as os from 'os';

/**
 * Video Moderation Service
 * Uses ffmpeg to extract frames from video, then analyzes frames with NSFW.js
 * 100% FREE - No API calls
 *
 * Process:
 * 1. Download video
 * 2. Extract frames at intervals (e.g., every 5 seconds)
 * 3. Analyze each frame with NSFW detection
 * 4. Reject if any frame contains inappropriate content
 * 5. Check video duration (prevent extremely long videos)
 */
@Injectable()
export class VideoModerationService {
  constructor(private readonly nsfwService: NSFWDetectionService) {}

  /**
   * Moderate a video file
   * @param videoUrl - URL or local path to video
   * @returns Moderation result
   */
  async moderateVideo(videoUrl: string): Promise<{
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
    duration?: number;
    framesAnalyzed?: number;
    flaggedFrames?: number;
    details?: unknown;
  }> {
    let tempDir: string | null = null;

    try {
      console.log(`🎬 Starting video moderation: ${videoUrl}`);

      // Create temp directory for frames
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'video-moderation-'));
      console.log(`📁 Temp directory: ${tempDir}`);

      // Get video duration
      const duration = await this.getVideoDuration(videoUrl);
      console.log(`⏱️ Video duration: ${duration}s`);

      // Check video duration limits
      const maxDuration = 300; // 5 minutes max for real estate videos
      if (duration > maxDuration) {
        return {
          approved: false,
          reason: `Video is too long (${Math.round(duration)}s). Maximum allowed is ${maxDuration}s (5 minutes).`,
          severity: 'WARNING',
          duration,
          framesAnalyzed: 0,
          flaggedFrames: 0,
        };
      }

      // Extract frames (every 5 seconds)
      const frameInterval = 5; // Extract 1 frame every 5 seconds
      const frameCount = Math.min(Math.ceil(duration / frameInterval), 20); // Max 20 frames

      console.log(`🎞️ Extracting ${frameCount} frames...`);
      const framePaths = await this.extractFrames(videoUrl, tempDir, frameInterval, frameCount);

      console.log(`✅ Extracted ${framePaths.length} frames`);

      // Analyze each frame
      console.log(`🔍 Analyzing ${framePaths.length} frames for NSFW content...`);
      const frameResults = [];
      let flaggedFrames = 0;

      for (let i = 0; i < framePaths.length; i++) {
        const framePath = framePaths[i];
        console.log(`🖼️ Analyzing frame ${i + 1}/${framePaths.length}...`);

        const result = await this.nsfwService.checkImage(`file://${framePath}`);
        frameResults.push({
          frame: i + 1,
          timestamp: i * frameInterval,
          ...result,
        });

        if (!result.approved) {
          flaggedFrames++;
          console.log(`❌ Frame ${i + 1} flagged: ${result.reason}`);

          // Reject immediately on first inappropriate frame
          return {
            approved: false,
            reason: `Inappropriate content detected in video at ${i * frameInterval}s: ${result.reason}`,
            severity: result.severity,
            duration,
            framesAnalyzed: i + 1,
            flaggedFrames,
            details: {
              flaggedFrame: i + 1,
              timestamp: i * frameInterval,
              frameResult: result,
            },
          };
        }
      }

      console.log(`✅ All ${framePaths.length} frames passed moderation`);

      return {
        approved: true,
        severity: 'SAFE',
        duration,
        framesAnalyzed: framePaths.length,
        flaggedFrames: 0,
        details: {
          allFrames: frameResults,
        },
      };
    } catch (error) {
      console.error('❌ Video moderation error:', error);

      // Fail open for technical errors (e.g., video format issues)
      return {
        approved: true,
        severity: 'SAFE',
        reason: `Video analysis failed: ${error instanceof Error ? error.message : String(error)}. Allowing video (manual review recommended).`,
        details: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    } finally {
      // Clean up temp directory
      if (tempDir) {
        try {
          await fs.rm(tempDir, { recursive: true, force: true });
          console.log(`🧹 Cleaned up temp directory: ${tempDir}`);
        } catch (error) {
          console.warn(`⚠️ Failed to clean up temp directory: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
  }

  /**
   * Get video duration in seconds
   */
  private async getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video duration: ${err.message}`));
          return;
        }

        const duration = metadata.format.duration;
        if (!duration) {
          reject(new Error('Could not determine video duration'));
          return;
        }

        resolve(duration);
      });
    });
  }

  /**
   * Extract frames from video at regular intervals
   */
  private async extractFrames(
    videoPath: string,
    outputDir: string,
    interval: number,
    maxFrames: number
  ): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const framePaths: string[] = [];
      const framePattern = path.join(outputDir, 'frame-%03d.jpg');

      ffmpeg(videoPath)
        .outputOptions([
          `-vf fps=1/${interval}`, // Extract 1 frame every N seconds
          '-frames:v', String(maxFrames), // Limit number of frames
          '-q:v', '2', // High quality JPEG
        ])
        .output(framePattern)
        .on('end', async () => {
          try {
            // Get list of extracted frames
            const files = await fs.readdir(outputDir);
            const jpgFiles = files
              .filter(f => f.endsWith('.jpg'))
              .sort()
              .map(f => path.join(outputDir, f));

            resolve(jpgFiles);
          } catch (error) {
            reject(new Error(`Failed to read extracted frames: ${error instanceof Error ? error.message : String(error)}`));
          }
        })
        .on('error', (err) => {
          reject(new Error(`Failed to extract frames: ${err.message}`));
        })
        .run();
    });
  }

  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.nsfwService.isReady();
  }
}
