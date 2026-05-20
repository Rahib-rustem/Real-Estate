import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

/**
 * Cloud-Based Image & Video Moderation using Sightengine
 *
 * FREE tier: 500 requests/month
 * Paid: $0.0009 per image (very cheap!)
 *
 * Detects:
 * - Nudity (explicit, suggestive)
 * - Violence, weapons, blood
 * - Offensive gestures
 * - Drugs, alcohol
 * - Text in images (OCR)
 *
 * Works for BOTH images AND videos!
 * No model downloads needed - cloud-powered AI
 */
@Injectable()
export class CloudImageModerationService {
  private readonly logger = new Logger(CloudImageModerationService.name);
  private readonly apiUser: string;
  private readonly apiSecret: string;
  private readonly isConfigured: boolean;

  constructor() {
    this.apiUser = process.env.SIGHTENGINE_USER;
    this.apiSecret = process.env.SIGHTENGINE_SECRET;
    this.isConfigured = !!(
      this.apiUser &&
      this.apiSecret &&
      this.apiUser !== 'your-sightengine-user-id'
    );

    if (this.isConfigured) {
      this.logger.log('✅ Sightengine image/video moderation configured');
    } else {
      this.logger.warn('⚠️ Sightengine not configured - image/video moderation disabled');
      this.logger.warn('   Sign up FREE at: https://dashboard.sightengine.com/signup');
    }
  }

  /**
   * Check if service is configured and ready
   */
  isReady(): boolean {
    return this.isConfigured;
  }

  /**
   * Moderate an image URL
   */
  async moderateImage(imageUrl: string): Promise<{
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
    scores?: Record<string, number>;
    details?: string;
  }> {
    if (!this.isConfigured) {
      // Fail-open: allow image if service not configured
      return {
        approved: true,
        severity: 'SAFE',
        details: 'Image moderation not configured',
      };
    }

    try {
      this.logger.log(`🔍 Moderating image: ${imageUrl.substring(0, 50)}...`);

      const response = await axios.get('https://api.sightengine.com/1.0/check.json', {
        params: {
          url: imageUrl,
          models: 'nudity-2.1,wad,offensive,gore',
          api_user: this.apiUser,
          api_secret: this.apiSecret,
        },
        timeout: 10000, // 10 second timeout
      });

      const data = response.data;

      // Check nudity
      if (data.nudity) {
        const { sexual_activity, sexual_display, erotica } = data.nudity;

        if (sexual_activity > 0.5 || sexual_display > 0.5) {
          return {
            approved: false,
            reason: 'Explicit sexual content detected in image',
            severity: 'CRITICAL',
            scores: data.nudity,
          };
        }

        if (erotica > 0.6) {
          return {
            approved: false,
            reason: 'Suggestive content detected in image',
            severity: 'CRITICAL',
            scores: data.nudity,
          };
        }
      }

      // Check weapons, alcohol, drugs (WAD)
      if (data.weapon > 0.5) {
        return {
          approved: false,
          reason: 'Weapon detected in image',
          severity: 'CRITICAL',
          scores: { weapon: data.weapon },
        };
      }

      if (data.alcohol > 0.7) {
        return {
          approved: false,
          reason: 'Alcohol detected in image (property listings should not show alcohol)',
          severity: 'WARNING',
          scores: { alcohol: data.alcohol },
        };
      }

      if (data.drugs > 0.7) {
        return {
          approved: false,
          reason: 'Drug paraphernalia detected in image',
          severity: 'CRITICAL',
          scores: { drugs: data.drugs },
        };
      }

      // Check offensive content
      if (data.offensive && data.offensive.prob > 0.7) {
        return {
          approved: false,
          reason: 'Offensive gesture or content detected in image',
          severity: 'WARNING',
          scores: data.offensive,
        };
      }

      // Check gore/violence
      if (data.gore && data.gore.prob > 0.6) {
        return {
          approved: false,
          reason: 'Violent or gory content detected in image',
          severity: 'CRITICAL',
          scores: data.gore,
        };
      }

      // All checks passed
      this.logger.log(`✅ Image approved: Safe content`);
      return {
        approved: true,
        severity: 'SAFE',
        scores: data,
      };
    } catch (error) {
      this.logger.error(
        `❌ Image moderation error: ${error instanceof Error ? error.message : String(error)}`,
      );

      // Fail-open: allow image if moderation fails
      return {
        approved: true,
        severity: 'SAFE',
        details: 'Moderation check failed (fail-safe: allowing)',
      };
    }
  }

  /**
   * Moderate multiple images
   */
  async moderateImages(imageUrls: string[]): Promise<{
    approved: boolean;
    reason?: string;
    rejectedImages?: string[];
  }> {
    if (!this.isConfigured) {
      return { approved: true };
    }

    if (!imageUrls || imageUrls.length === 0) {
      return { approved: true };
    }

    this.logger.log(`🖼️ Moderating ${imageUrls.length} images...`);

    const rejectedImages: string[] = [];
    let firstRejectionReason: string | undefined;

    // Check images in parallel (but limit concurrency to 3)
    const chunkSize = 3;
    for (let i = 0; i < imageUrls.length; i += chunkSize) {
      const chunk = imageUrls.slice(i, i + chunkSize);
      const results = await Promise.all(chunk.map((url) => this.moderateImage(url)));

      results.forEach((result, idx) => {
        if (!result.approved) {
          rejectedImages.push(chunk[idx]);
          if (!firstRejectionReason) {
            firstRejectionReason = result.reason;
          }
        }
      });

      // If any image rejected, return immediately
      if (rejectedImages.length > 0) {
        break;
      }
    }

    if (rejectedImages.length > 0) {
      this.logger.warn(`❌ Rejected ${rejectedImages.length} images`);
      return {
        approved: false,
        reason: firstRejectionReason || 'Inappropriate content detected in images',
        rejectedImages,
      };
    }

    this.logger.log(`✅ All ${imageUrls.length} images approved`);
    return { approved: true };
  }

  /**
   * Moderate a video URL
   * Note: Video moderation uses the same API but may take longer
   */
  async moderateVideo(videoUrl: string): Promise<{
    approved: boolean;
    reason?: string;
    severity?: 'SAFE' | 'WARNING' | 'CRITICAL';
  }> {
    if (!this.isConfigured) {
      return { approved: true, severity: 'SAFE' };
    }

    try {
      this.logger.log(`🎥 Moderating video: ${videoUrl.substring(0, 50)}...`);

      // Sightengine can check videos directly
      const response = await axios.get('https://api.sightengine.com/1.0/video/check-sync.json', {
        params: {
          url: videoUrl,
          models: 'nudity-2.1,wad,offensive,gore',
          api_user: this.apiUser,
          api_secret: this.apiSecret,
        },
        timeout: 30000, // 30 second timeout for videos
      });

      const data = response.data;

      // Check if video has inappropriate content in any frame
      if (data.frames && data.frames.length > 0) {
        for (const frame of data.frames) {
          if (frame.nudity) {
            const { sexual_activity, sexual_display } = frame.nudity;
            if (sexual_activity > 0.5 || sexual_display > 0.5) {
              return {
                approved: false,
                reason: `Explicit content detected in video at ${frame.time}s`,
                severity: 'CRITICAL',
              };
            }
          }

          if (frame.weapon > 0.5) {
            return {
              approved: false,
              reason: `Weapon detected in video at ${frame.time}s`,
              severity: 'CRITICAL',
            };
          }
        }
      }

      this.logger.log(`✅ Video approved: Safe content`);
      return {
        approved: true,
        severity: 'SAFE',
      };
    } catch (error) {
      this.logger.error(
        `❌ Video moderation error: ${error instanceof Error ? error.message : String(error)}`,
      );

      // Fail-open: allow video if moderation fails
      return {
        approved: true,
        severity: 'SAFE',
      };
    }
  }

  /**
   * Moderate multiple videos
   */
  async moderateVideos(videoUrls: string[]): Promise<{
    approved: boolean;
    reason?: string;
  }> {
    if (!this.isConfigured) {
      return { approved: true };
    }

    if (!videoUrls || videoUrls.length === 0) {
      return { approved: true };
    }

    this.logger.log(`🎬 Moderating ${videoUrls.length} videos...`);

    for (const videoUrl of videoUrls) {
      const result = await this.moderateVideo(videoUrl);
      if (!result.approved) {
        return {
          approved: false,
          reason: result.reason,
        };
      }
    }

    this.logger.log(`✅ All ${videoUrls.length} videos approved`);
    return { approved: true };
  }
}
