import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from '@apartments/database';
import { MediaType } from '@apartments/shared';
import Redis from 'ioredis';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * Video Processing Status
 */
export enum VideoProcessingStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  VALIDATING = 'validating',
  MODERATING = 'moderating',
  EDITING = 'editing',
  TRANSCODING = 'transcoding',
  GENERATING_HLS = 'generating_hls',
  GENERATING_THUMBNAILS = 'generating_thumbnails',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * Video Processing Progress
 */
export interface VideoProcessingProgress {
  mediaId: string;
  listingId: string;
  status: VideoProcessingStatus;
  progress: number; // 0-100
  currentStep: string;
  totalSteps: number;
  currentStepNumber: number;
  message?: string;
  error?: string;
  startedAt: Date;
  updatedAt: Date;
  estimatedTimeRemaining?: number; // seconds
}

/**
 * Video Status Service
 *
 * Tracks video processing progress in Redis for real-time updates.
 * Provides Server-Sent Events (SSE) support for frontend polling.
 */
@Injectable()
export class VideoStatusService {
  private readonly logger = new Logger(VideoStatusService.name);
  private redis: Redis | null = null;
  private readonly STATUS_TTL = 3600; // 1 hour

  // Processing steps and their weights for progress calculation
  private readonly PROCESSING_STEPS = [
    { status: VideoProcessingStatus.VALIDATING, weight: 5, label: 'Faylın yoxlanması' },
    { status: VideoProcessingStatus.MODERATING, weight: 15, label: 'Məzmun moderasiyası' },
    { status: VideoProcessingStatus.EDITING, weight: 20, label: 'Video redaktəsi' },
    { status: VideoProcessingStatus.TRANSCODING, weight: 30, label: 'Video transkodlaşdırma' },
    { status: VideoProcessingStatus.GENERATING_HLS, weight: 20, label: 'HLS yaradılması' },
    {
      status: VideoProcessingStatus.GENERATING_THUMBNAILS,
      weight: 10,
      label: 'Önizləmə şəkilləri',
    },
  ];

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
  ) {
    this.initRedis();
  }

  private async initRedis() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.redis = new Redis(redisUrl);
      this.logger.log('Video status Redis connection established');
    } catch (error: unknown) {
      this.logger.warn(
        `Redis connection failed: ${getErrorMessage(error)}. Using in-memory fallback.`,
      );
      this.redis = null;
    }
  }

  /**
   * Get Redis key for video status
   */
  private getStatusKey(mediaId: string): string {
    return `video:status:${mediaId}`;
  }

  /**
   * Initialize video processing status
   */
  async initializeStatus(mediaId: string, listingId: string): Promise<void> {
    const progress: VideoProcessingProgress = {
      mediaId,
      listingId,
      status: VideoProcessingStatus.PENDING,
      progress: 0,
      currentStep: 'Yükləmə tamamlandı, emal gözlənilir',
      totalSteps: this.PROCESSING_STEPS.length,
      currentStepNumber: 0,
      startedAt: new Date(),
      updatedAt: new Date(),
    };

    await this.saveStatus(mediaId, progress);
    this.logger.log(`Initialized video status for ${mediaId}`);
  }

  /**
   * Update video processing status
   */
  async updateStatus(
    mediaId: string,
    status: VideoProcessingStatus,
    message?: string,
  ): Promise<void> {
    const current = await this.getStatus(mediaId);
    if (!current) {
      this.logger.warn(`No status found for ${mediaId}, initializing`);
      return;
    }

    // Calculate progress based on step
    const stepIndex = this.PROCESSING_STEPS.findIndex((s) => s.status === status);
    const step = this.PROCESSING_STEPS[stepIndex];

    let progress = 0;
    if (stepIndex >= 0) {
      // Sum weights of completed steps
      for (let i = 0; i < stepIndex; i++) {
        progress += this.PROCESSING_STEPS[i].weight;
      }
      // Add half of current step
      progress += step.weight / 2;
    }

    if (status === VideoProcessingStatus.COMPLETED) {
      progress = 100;
    }

    const updated: VideoProcessingProgress = {
      ...current,
      status,
      progress,
      currentStep: step?.label || message || status,
      currentStepNumber: stepIndex + 1,
      message,
      updatedAt: new Date(),
    };

    await this.saveStatus(mediaId, updated);
    this.logger.log(`Updated video status for ${mediaId}: ${status} (${progress}%)`);
  }

  /**
   * Mark video processing as complete
   */
  async markCompleted(mediaId: string): Promise<void> {
    const current = await this.getStatus(mediaId);
    if (!current) return;

    const updated: VideoProcessingProgress = {
      ...current,
      status: VideoProcessingStatus.COMPLETED,
      progress: 100,
      currentStep: 'Tamamlandı',
      currentStepNumber: this.PROCESSING_STEPS.length,
      message: 'Video uğurla emal edildi',
      updatedAt: new Date(),
    };

    await this.saveStatus(mediaId, updated);

    // Update media record
    await this.mediaRepository.update(
      { id: mediaId },
      { meta: () => `meta || '{"processingStatus": "completed"}'::jsonb` },
    );

    this.logger.log(`Video ${mediaId} processing completed`);
  }

  /**
   * Mark video processing as failed
   */
  async markFailed(mediaId: string, error: string): Promise<void> {
    const current = await this.getStatus(mediaId);
    if (!current) return;

    const updated: VideoProcessingProgress = {
      ...current,
      status: VideoProcessingStatus.FAILED,
      currentStep: 'Xəta baş verdi',
      error,
      updatedAt: new Date(),
    };

    await this.saveStatus(mediaId, updated);
    this.logger.error(`Video ${mediaId} processing failed: ${error}`);
  }

  /**
   * Get current video processing status
   */
  async getStatus(mediaId: string): Promise<VideoProcessingProgress | null> {
    try {
      if (this.redis) {
        const data = await this.redis.get(this.getStatusKey(mediaId));
        if (data) {
          return JSON.parse(data);
        }
      }

      // Fallback to database
      const media = await this.mediaRepository.findOne({ where: { id: mediaId } });
      if (media) {
        return {
          mediaId,
          listingId: media.listingId,
          status: ((media.meta as { processingStatus?: string })?.processingStatus as VideoProcessingStatus) || VideoProcessingStatus.PENDING,
          progress: (media.meta as { processingStatus?: string })?.processingStatus === 'completed' ? 100 : 0,
          currentStep: 'Status yüklənir',
          totalSteps: this.PROCESSING_STEPS.length,
          currentStepNumber: 0,
          startedAt: media.createdAt,
          updatedAt: new Date(),
        };
      }

      return null;
    } catch (error: unknown) {
      this.logger.error(`Error getting status for ${mediaId}: ${getErrorMessage(error)}`);
      return null;
    }
  }

  /**
   * Get status for all videos in a listing
   */
  async getListingVideoStatuses(listingId: string): Promise<VideoProcessingProgress[]> {
    const media = await this.mediaRepository.find({
      where: { listingId, type: 'video' as import('@apartments/shared').MediaType },
    });

    const statuses: VideoProcessingProgress[] = [];
    for (const m of media) {
      const status = await this.getStatus(m.id);
      if (status) {
        statuses.push(status);
      }
    }

    return statuses;
  }

  /**
   * Save status to Redis
   */
  private async saveStatus(mediaId: string, progress: VideoProcessingProgress): Promise<void> {
    try {
      if (this.redis) {
        await this.redis.setex(
          this.getStatusKey(mediaId),
          this.STATUS_TTL,
          JSON.stringify(progress),
        );
      }
    } catch (error: unknown) {
      this.logger.error(`Error saving status for ${mediaId}: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Subscribe to status updates (for SSE)
   */
  async *subscribeToStatus(mediaId: string): AsyncGenerator<VideoProcessingProgress | null> {
    let lastStatus: string | null = null;

    while (true) {
      const status = await this.getStatus(mediaId);

      if (status) {
        const statusJson = JSON.stringify(status);
        if (statusJson !== lastStatus) {
          lastStatus = statusJson;
          yield status;
        }

        // Stop if completed or failed
        if (
          status.status === VideoProcessingStatus.COMPLETED ||
          status.status === VideoProcessingStatus.FAILED
        ) {
          break;
        }
      }

      // Poll every 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  /**
   * Clean up old statuses
   */
  async cleanupOldStatuses(): Promise<void> {
    // Redis handles TTL automatically
    this.logger.debug('Status cleanup not needed - Redis TTL handles expiration');
  }
}
