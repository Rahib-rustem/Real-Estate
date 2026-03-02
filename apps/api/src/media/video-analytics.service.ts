import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan } from 'typeorm';
import { Media, Listing } from '@apartments/database';
import Redis from 'ioredis';

import { MediaType } from '@apartments/shared';
import { getErrorMessage } from '../common/types/errors.types';
/**
 * Video view event
 */
export interface VideoViewEvent {
  mediaId: string;
  listingId: string;
  userId?: string;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  watchDuration: number; // seconds
  totalDuration: number;
  completionRate: number; // 0-100
  qualityLevel?: string;
  bufferingEvents: number;
  seekEvents: number;
}

/**
 * Video analytics summary
 */
export interface VideoAnalytics {
  mediaId: string;
  totalViews: number;
  uniqueViewers: number;
  averageWatchTime: number;
  averageCompletionRate: number;
  totalWatchTime: number;
  peakConcurrentViewers: number;
  qualityDistribution: Record<string, number>;
  bufferingRate: number;
  viewsByDate: { date: string; views: number }[];
}

/**
 * System-wide video statistics
 */
export interface VideoSystemStats {
  totalVideos: number;
  totalViews: number;
  totalWatchTime: number;
  averageCompletionRate: number;
  processingQueue: {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
  };
  storageUsed: number;
  bandwidth: {
    today: number;
    thisWeek: number;
    thisMonth: number;
  };
  topVideos: { mediaId: string; listingId: string; views: number }[];
  errorRate: number;
}

/**
 * Video Analytics Service
 *
 * Tracks and reports on video engagement metrics:
 * - View counts and unique viewers
 * - Watch time and completion rates
 * - Quality switching and buffering
 * - Real-time concurrent viewers
 * - Processing queue status
 */
@Injectable()
export class VideoAnalyticsService implements OnModuleInit {
  private readonly logger = new Logger(VideoAnalyticsService.name);
  private redis: Redis | null = null;
  private readonly ANALYTICS_TTL = 86400 * 30; // 30 days
  private readonly REALTIME_TTL = 300; // 5 minutes for real-time data

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
  ) {}

  async onModuleInit() {
    await this.initRedis();
  }

  private async initRedis(): Promise<void> {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.redis = new Redis(redisUrl);
      this.logger.log('Video analytics Redis connection established');
    } catch (error: unknown) {
      this.logger.warn(`Redis connection failed: ${getErrorMessage(error)}`);
      this.redis = null;
    }
  }

  /**
   * Record a video view event
   */
  async recordView(event: VideoViewEvent): Promise<void> {
    try {
      const dateKey = this.getDateKey(event.timestamp);

      if (this.redis) {
        const pipeline = this.redis.pipeline();

        // Increment total views
        pipeline.hincrby(`video:${event.mediaId}:stats`, 'totalViews', 1);

        // Track unique viewers (using HyperLogLog for efficiency)
        pipeline.pfadd(`video:${event.mediaId}:viewers`, event.sessionId);

        // Track watch time
        pipeline.hincrbyfloat(
          `video:${event.mediaId}:stats`,
          'totalWatchTime',
          event.watchDuration,
        );

        // Track completion rate (store sum for averaging)
        pipeline.hincrbyfloat(
          `video:${event.mediaId}:stats`,
          'completionRateSum',
          event.completionRate,
        );

        // Track views by date
        pipeline.hincrby(`video:${event.mediaId}:daily`, dateKey, 1);

        // Track quality distribution
        if (event.qualityLevel) {
          pipeline.hincrby(`video:${event.mediaId}:quality`, event.qualityLevel, 1);
        }

        // Track buffering events
        pipeline.hincrby(`video:${event.mediaId}:stats`, 'bufferingEvents', event.bufferingEvents);

        // Track real-time viewers (expires quickly)
        pipeline.setex(`video:${event.mediaId}:viewer:${event.sessionId}`, this.REALTIME_TTL, '1');

        // Global stats
        pipeline.hincrby('video:global:stats', 'totalViews', 1);
        pipeline.hincrbyfloat('video:global:stats', 'totalWatchTime', event.watchDuration);
        pipeline.hincrby(`video:global:daily:${dateKey}`, 'views', 1);
        pipeline.hincrbyfloat(`video:global:daily:${dateKey}`, 'watchTime', event.watchDuration);

        // Set TTL on stats keys
        pipeline.expire(`video:${event.mediaId}:stats`, this.ANALYTICS_TTL);
        pipeline.expire(`video:${event.mediaId}:daily`, this.ANALYTICS_TTL);
        pipeline.expire(`video:${event.mediaId}:quality`, this.ANALYTICS_TTL);

        await pipeline.exec();
      }

      this.logger.debug(`Recorded view for video ${event.mediaId}`);
    } catch (error: unknown) {
      this.logger.error(`Failed to record view: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Get analytics for a specific video
   */
  async getVideoAnalytics(mediaId: string): Promise<VideoAnalytics> {
    const analytics: VideoAnalytics = {
      mediaId,
      totalViews: 0,
      uniqueViewers: 0,
      averageWatchTime: 0,
      averageCompletionRate: 0,
      totalWatchTime: 0,
      peakConcurrentViewers: 0,
      qualityDistribution: {},
      bufferingRate: 0,
      viewsByDate: [],
    };

    try {
      if (this.redis) {
        // Get stats
        const stats = await this.redis.hgetall(`video:${mediaId}:stats`);
        analytics.totalViews = parseInt(stats?.totalViews || '0', 10);
        analytics.totalWatchTime = parseFloat(stats?.totalWatchTime || '0');

        // Calculate averages
        if (analytics.totalViews > 0) {
          analytics.averageWatchTime = analytics.totalWatchTime / analytics.totalViews;
          const completionSum = parseFloat(stats?.completionRateSum || '0');
          analytics.averageCompletionRate = completionSum / analytics.totalViews;
        }

        // Get unique viewers
        analytics.uniqueViewers = await this.redis.pfcount(`video:${mediaId}:viewers`);

        // Get quality distribution (convert string values to numbers)
        const qualityRaw = (await this.redis.hgetall(`video:${mediaId}:quality`)) || {};
        analytics.qualityDistribution = Object.fromEntries(
          Object.entries(qualityRaw).map(([key, value]) => [key, parseInt(value, 10) || 0]),
        );

        // Get buffering rate
        const bufferingEvents = parseInt(stats?.bufferingEvents || '0', 10);
        analytics.bufferingRate =
          analytics.totalViews > 0 ? bufferingEvents / analytics.totalViews : 0;

        // Get views by date (last 30 days)
        const dailyStats = await this.redis.hgetall(`video:${mediaId}:daily`);
        analytics.viewsByDate = Object.entries(dailyStats || {})
          .map(([date, views]) => ({ date, views: parseInt(views, 10) }))
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-30);

        // Get real-time concurrent viewers
        const viewerKeys = await this.redis.keys(`video:${mediaId}:viewer:*`);
        analytics.peakConcurrentViewers = viewerKeys.length;
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to get analytics for ${mediaId}: ${getErrorMessage(error)}`);
    }

    return analytics;
  }

  /**
   * Get analytics for all videos in a listing
   */
  async getListingAnalytics(listingId: string): Promise<{
    listingId: string;
    totalVideos: number;
    totalViews: number;
    totalWatchTime: number;
    videos: VideoAnalytics[];
  }> {
    const videos = await this.mediaRepository.find({
      where: { listingId, type: 'video' as import('@apartments/shared').MediaType },
    });

    const videoAnalytics: VideoAnalytics[] = [];
    let totalViews = 0;
    let totalWatchTime = 0;

    for (const video of videos) {
      const analytics = await this.getVideoAnalytics(video.id);
      videoAnalytics.push(analytics);
      totalViews += analytics.totalViews;
      totalWatchTime += analytics.totalWatchTime;
    }

    return {
      listingId,
      totalVideos: videos.length,
      totalViews,
      totalWatchTime,
      videos: videoAnalytics,
    };
  }

  /**
   * Get system-wide video statistics
   */
  async getSystemStats(): Promise<VideoSystemStats> {
    const stats: VideoSystemStats = {
      totalVideos: 0,
      totalViews: 0,
      totalWatchTime: 0,
      averageCompletionRate: 0,
      processingQueue: {
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
      },
      storageUsed: 0,
      bandwidth: {
        today: 0,
        thisWeek: 0,
        thisMonth: 0,
      },
      topVideos: [],
      errorRate: 0,
    };

    try {
      // Get total videos from database
      stats.totalVideos = await this.mediaRepository.count({
        where: { type: MediaType.VIDEO },
      });

      if (this.redis) {
        // Get global stats
        const globalStats = await this.redis.hgetall('video:global:stats');
        stats.totalViews = parseInt(globalStats?.totalViews || '0', 10);
        stats.totalWatchTime = parseFloat(globalStats?.totalWatchTime || '0');

        // Get today's stats
        const today = this.getDateKey(new Date());
        const todayStats = await this.redis.hgetall(`video:global:daily:${today}`);
        stats.bandwidth.today = parseFloat(todayStats?.watchTime || '0');

        // Get processing queue stats
        const queueStats = await this.redis.hgetall('video:processing:stats');
        stats.processingQueue = {
          pending: parseInt(queueStats?.pending || '0', 10),
          processing: parseInt(queueStats?.processing || '0', 10),
          completed: parseInt(queueStats?.completed || '0', 10),
          failed: parseInt(queueStats?.failed || '0', 10),
        };

        // Calculate error rate
        const totalProcessed = stats.processingQueue.completed + stats.processingQueue.failed;
        stats.errorRate = totalProcessed > 0 ? stats.processingQueue.failed / totalProcessed : 0;

        // Get top videos (by views)
        const videoKeys = await this.redis.keys('video:*:stats');
        const videoViews: { mediaId: string; views: number }[] = [];

        for (const key of videoKeys.slice(0, 100)) {
          const mediaId = key.split(':')[1];
          if (mediaId && mediaId !== 'global' && mediaId !== 'processing') {
            const views = await this.redis.hget(key, 'totalViews');
            videoViews.push({ mediaId, views: parseInt(views || '0', 10) });
          }
        }

        stats.topVideos = videoViews
          .sort((a, b) => b.views - a.views)
          .slice(0, 10)
          .map((v) => ({ ...v, listingId: '' }));

        // Get listing IDs for top videos
        for (const video of stats.topVideos) {
          const media = await this.mediaRepository.findOne({
            where: { id: video.mediaId },
            select: ['listingId'],
          });
          video.listingId = media?.listingId || '';
        }
      }

      // Get storage used
      const allMedia = await this.mediaRepository.find({
        where: { type: MediaType.VIDEO },
        select: ['meta'],
      });
      stats.storageUsed = allMedia.reduce((sum, m) => {
        const size = (m.meta as { size?: number })?.size || 0;
        return sum + size;
      }, 0);
    } catch (error: unknown) {
      this.logger.error(`Failed to get system stats: ${getErrorMessage(error)}`);
    }

    return stats;
  }

  /**
   * Update processing queue stats
   */
  async updateProcessingStats(
    status: 'pending' | 'processing' | 'completed' | 'failed',
    increment: number = 1,
  ): Promise<void> {
    if (this.redis) {
      await this.redis.hincrby('video:processing:stats', status, increment);
    }
  }

  /**
   * Get real-time concurrent viewers across all videos
   */
  async getRealtimeViewers(): Promise<{
    total: number;
    byVideo: { mediaId: string; viewers: number }[];
  }> {
    let total = 0;
    const byVideo: { mediaId: string; viewers: number }[] = [];

    try {
      if (this.redis) {
        const allViewerKeys = await this.redis.keys('video:*:viewer:*');
        total = allViewerKeys.length;

        // Group by video
        const videoViewers: Record<string, number> = {};
        for (const key of allViewerKeys) {
          const parts = key.split(':');
          const mediaId = parts[1];
          if (mediaId) {
            videoViewers[mediaId] = (videoViewers[mediaId] || 0) + 1;
          }
        }

        byVideo.push(
          ...Object.entries(videoViewers)
            .map(([mediaId, viewers]) => ({ mediaId, viewers }))
            .sort((a, b) => b.viewers - a.viewers),
        );
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to get realtime viewers: ${getErrorMessage(error)}`);
    }

    return { total, byVideo };
  }

  /**
   * Export analytics data
   */
  async exportAnalytics(
    startDate: Date,
    endDate: Date,
  ): Promise<{
    period: { start: string; end: string };
    dailyStats: { date: string; views: number; watchTime: number }[];
    totalViews: number;
    totalWatchTime: number;
  }> {
    const dailyStats: { date: string; views: number; watchTime: number }[] = [];
    let totalViews = 0;
    let totalWatchTime = 0;

    if (this.redis) {
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        const dateKey = this.getDateKey(currentDate);
        const stats = await this.redis.hgetall(`video:global:daily:${dateKey}`);

        const views = parseInt(stats?.views || '0', 10);
        const watchTime = parseFloat(stats?.watchTime || '0');

        dailyStats.push({ date: dateKey, views, watchTime });
        totalViews += views;
        totalWatchTime += watchTime;

        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    return {
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
      },
      dailyStats,
      totalViews,
      totalWatchTime,
    };
  }

  /**
   * Helper: Get date key for Redis
   */
  private getDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
