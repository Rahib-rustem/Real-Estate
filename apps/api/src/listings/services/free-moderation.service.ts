import { Injectable, Logger } from '@nestjs/common';
import { NSFWDetectionService } from './nsfw-detection.service';
import { TextModerationService } from './text-moderation.service';
import { VideoModerationService } from './video-moderation.service';
import { ProfanityDetectionService } from './profanity-detection.service';
import { CloudImageModerationService } from './cloud-image-moderation.service';

export interface ModerationResult {
  approved: boolean;
  rejectionReason?: string;
  severity: 'SAFE' | 'WARNING' | 'CRITICAL';
  images?: {
    approved: boolean;
    rejectedImage?: string;
    rejectedImages?: string[];
    reason?: string;
    results?: any[];
  };
  videos?: {
    approved: boolean;
    rejectedVideo?: string;
    reason?: string;
    results?: any[];
  };
  text?: {
    approved: boolean;
    reason?: string;
    categories: any;
    scores: any;
  };
  profanity?: {
    detected: boolean;
    words: string[];
  };
}

/**
 * Free Moderation Service
 * Orchestrates all FREE moderation services:
 * - NSFW.js for image moderation (100% FREE)
 * - OpenAI for text moderation (100% FREE)
 * - FFmpeg + NSFW.js for video moderation (100% FREE)
 * - bad-words for profanity detection (100% FREE)
 *
 * Total Cost: $0/month, unlimited usage
 */
@Injectable()
export class FreeModerationService {
  private readonly logger = new Logger(FreeModerationService.name);

  constructor(
    private readonly nsfwService: NSFWDetectionService,
    private readonly textService: TextModerationService,
    private readonly videoService: VideoModerationService,
    private readonly profanityService: ProfanityDetectionService,
    private readonly cloudImageService: CloudImageModerationService,
  ) {}

  /**
   * Moderate a complete listing (images + videos + text)
   * @param dto - Listing data to moderate
   * @returns Moderation result with approval status
   */
  async moderateListing(dto: {
    title?: string;
    description?: string;
    mediaUrls?: string[]; // Image URLs
    videoUrls?: string[]; // Video URLs
  }): Promise<ModerationResult> {
    this.logger.log('🔍 Starting comprehensive listing moderation...');

    const result: ModerationResult = {
      approved: true,
      severity: 'SAFE',
    };

    // Step 1: Quick profanity check (fastest)
    const combinedText = `${dto.title || ''} ${dto.description || ''}`.trim();
    if (combinedText) {
      const profanityCheck = await this.profanityService.checkText(combinedText);
      if (profanityCheck.isProfane && profanityCheck.detectedWords.length > 0) {
        result.approved = false;
        result.rejectionReason = `Profanity detected: ${profanityCheck.detectedWords.join(', ')}`;
        result.severity = 'CRITICAL';
        result.profanity = {
          detected: true,
          words: profanityCheck.detectedWords,
        };

        this.logger.warn(`❌ Listing rejected: Profanity detected`);
        return result;
      }
    }

    // Step 2: Image moderation (cloud-powered AI)
    if (dto.mediaUrls && dto.mediaUrls.length > 0) {
      this.logger.log(`🖼️ Moderating ${dto.mediaUrls.length} images with cloud AI...`);

      // Try cloud service first (Sightengine)
      if (this.cloudImageService.isReady()) {
        const imageResult = await this.cloudImageService.moderateImages(dto.mediaUrls);
        result.images = imageResult;

        if (!imageResult.approved) {
          result.approved = false;
          result.rejectionReason = imageResult.reason;
          result.severity = 'CRITICAL';

          this.logger.warn(`❌ Listing rejected: Image moderation failed - ${imageResult.reason}`);
          return result;
        }

        this.logger.log(`✅ All ${dto.mediaUrls.length} images passed cloud moderation`);
      } else {
        // Fallback to local NSFW.js if cloud not configured
        const imageResult = await this.nsfwService.checkImages(dto.mediaUrls);
        result.images = imageResult;

        if (!imageResult.approved) {
          result.approved = false;
          result.rejectionReason = imageResult.reason;
          result.severity = 'CRITICAL';

          this.logger.warn(`❌ Listing rejected: Image moderation failed - ${imageResult.reason}`);
          return result;
        }

        this.logger.log(`✅ All ${dto.mediaUrls.length} images passed local moderation`);
      }
    }

    // Step 3: Video moderation (cloud-powered AI)
    if (dto.videoUrls && dto.videoUrls.length > 0) {
      this.logger.log(`🎬 Moderating ${dto.videoUrls.length} videos with cloud AI...`);

      // Try cloud service first (Sightengine)
      if (this.cloudImageService.isReady()) {
        const videoResult = await this.cloudImageService.moderateVideos(dto.videoUrls);

        if (!videoResult.approved) {
          result.approved = false;
          result.rejectionReason = videoResult.reason;
          result.severity = 'CRITICAL';
          result.videos = {
            approved: false,
            reason: videoResult.reason,
          };

          this.logger.warn(`❌ Listing rejected: Video moderation failed - ${videoResult.reason}`);
          return result;
        }

        this.logger.log(`✅ All ${dto.videoUrls.length} videos passed cloud moderation`);
      } else {
        // Fallback to local video service if cloud not configured
        const videoResults = [];
        for (const videoUrl of dto.videoUrls) {
          const videoResult = await this.videoService.moderateVideo(videoUrl);
          videoResults.push(videoResult);

          if (!videoResult.approved) {
            result.approved = false;
            result.rejectionReason = videoResult.reason;
            result.severity = videoResult.severity;
            result.videos = {
              approved: false,
              rejectedVideo: videoUrl,
              reason: videoResult.reason,
              results: videoResults,
            };

            this.logger.warn(`❌ Listing rejected: Video moderation failed - ${videoResult.reason}`);
            return result;
          }
        }
      }

      result.videos = {
        approved: true,
      };

      this.logger.log(`✅ All ${dto.videoUrls.length} videos passed moderation`);
    }

    // Step 4: Deep text moderation with OpenAI (if text present)
    if (combinedText) {
      this.logger.log(`📝 Moderating text (${combinedText.length} chars)...`);

      const textResult = await this.textService.moderateText(combinedText);
      result.text = textResult;

      if (!textResult.approved) {
        result.approved = false;
        result.rejectionReason = textResult.reason;
        result.severity = textResult.severity;

        this.logger.warn(`❌ Listing rejected: Text moderation failed - ${textResult.reason}`);
        return result;
      }

      this.logger.log(`✅ Text passed moderation`);
    }

    // All checks passed
    this.logger.log(`✅ Listing moderation complete - APPROVED`);
    return result;
  }

  /**
   * Moderate only images (useful for partial moderation)
   */
  async moderateImages(imageUrls: string[]): Promise<ModerationResult['images']> {
    return this.nsfwService.checkImages(imageUrls);
  }

  /**
   * Moderate only videos
   */
  async moderateVideos(videoUrls: string[]): Promise<ModerationResult['videos']> {
    const results = [];
    for (const videoUrl of videoUrls) {
      const result = await this.videoService.moderateVideo(videoUrl);
      results.push(result);

      if (!result.approved) {
        return {
          approved: false,
          rejectedVideo: videoUrl,
          reason: result.reason,
          results,
        };
      }
    }

    return {
      approved: true,
      results,
    };
  }

  /**
   * Moderate only text
   */
  async moderateText(text: string): Promise<ModerationResult['text']> {
    // Quick profanity check first
    const profanityCheck = await this.profanityService.checkText(text);
    if (profanityCheck.isProfane && profanityCheck.detectedWords.length > 0) {
      return {
        approved: false,
        reason: `Profanity detected: ${profanityCheck.detectedWords.join(', ')}`,
        categories: {},
        scores: {},
      };
    }

    // Deep moderation with OpenAI
    return this.textService.moderateText(text);
  }

  /**
   * Check if all services are ready
   */
  isReady(): {
    nsfw: boolean;
    text: boolean;
    video: boolean;
    profanity: boolean;
    allReady: boolean;
  } {
    const status = {
      nsfw: this.nsfwService.isReady(),
      text: this.textService.isReady(),
      video: this.videoService.isReady(),
      profanity: true, // bad-words is always ready
    };

    return {
      ...status,
      allReady: status.nsfw && status.text && status.video && status.profanity,
    };
  }

  /**
   * Get service health status
   */
  getHealthStatus(): string {
    const status = this.isReady();

    if (status.allReady) {
      return '✅ All moderation services operational';
    }

    const issues = [];
    if (!status.nsfw) issues.push('NSFW detection offline');
    if (!status.text) issues.push('Text moderation offline');
    if (!status.video) issues.push('Video moderation offline');

    return `⚠️ Issues: ${issues.join(', ')}. Listings will be allowed by default (fail-open).`;
  }
}
