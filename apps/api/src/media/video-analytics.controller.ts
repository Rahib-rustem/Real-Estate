import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import { VideoAnalyticsService, VideoViewEvent } from './video-analytics.service';
import { StorageLifecycleService } from './storage-lifecycle.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

/**
 * Video view tracking DTO
 */
interface TrackViewDto {
  mediaId: string;
  listingId: string;
  sessionId: string;
  watchDuration: number;
  totalDuration: number;
  completionRate: number;
  qualityLevel?: string;
  bufferingEvents?: number;
  seekEvents?: number;
}

@ApiTags('video-analytics')
@Controller('media/analytics')
export class VideoAnalyticsController {
  constructor(
    private readonly analyticsService: VideoAnalyticsService,
    private readonly storageService: StorageLifecycleService,
  ) {}

  /**
   * Track video view event
   * Called by video player when user watches a video
   */
  @Post('track')
  @Public()
  @ApiOperation({ summary: 'Track video view event' })
  async trackView(
    @Body() dto: TrackViewDto,
    @Req() req: Request,
  ): Promise<{ success: boolean }> {
    const event: VideoViewEvent = {
      mediaId: dto.mediaId,
      listingId: dto.listingId,
      sessionId: dto.sessionId,
      ipAddress: req.ip || req.socket?.remoteAddress || '0.0.0.0',
      userAgent: req.headers['user-agent'] || '',
      timestamp: new Date(),
      watchDuration: dto.watchDuration,
      totalDuration: dto.totalDuration,
      completionRate: dto.completionRate,
      qualityLevel: dto.qualityLevel,
      bufferingEvents: dto.bufferingEvents || 0,
      seekEvents: dto.seekEvents || 0,
    };

    await this.analyticsService.recordView(event);
    return { success: true };
  }

  /**
   * Get analytics for a specific video
   */
  @Get('video/:mediaId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get video analytics' })
  async getVideoAnalytics(@Param('mediaId') mediaId: string) {
    return this.analyticsService.getVideoAnalytics(mediaId);
  }

  /**
   * Get analytics for all videos in a listing
   */
  @Get('listing/:listingId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listing video analytics' })
  async getListingAnalytics(@Param('listingId') listingId: string) {
    return this.analyticsService.getListingAnalytics(listingId);
  }

  /**
   * Get system-wide statistics (admin only)
   */
  @Get('system')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get system-wide video statistics' })
  async getSystemStats() {
    return this.analyticsService.getSystemStats();
  }

  /**
   * Get real-time concurrent viewers
   */
  @Get('realtime')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real-time concurrent viewers' })
  async getRealtimeViewers() {
    return this.analyticsService.getRealtimeViewers();
  }

  /**
   * Get storage statistics
   */
  @Get('storage')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get storage statistics' })
  async getStorageStats() {
    return this.storageService.getStorageStats();
  }

  /**
   * Export analytics data
   */
  @Get('export')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export analytics data for date range' })
  async exportAnalytics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { error: 'Invalid date format. Use ISO 8601 format.' };
    }

    return this.analyticsService.exportAnalytics(start, end);
  }

  /**
   * Dashboard summary endpoint
   * Returns all key metrics for monitoring dashboard
   */
  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get monitoring dashboard data' })
  async getDashboard() {
    const [systemStats, realtimeViewers, storageStats] = await Promise.all([
      this.analyticsService.getSystemStats(),
      this.analyticsService.getRealtimeViewers(),
      this.storageService.getStorageStats(),
    ]);

    // Calculate health score (0-100)
    const healthScore = this.calculateHealthScore(systemStats, storageStats);

    return {
      timestamp: new Date().toISOString(),
      health: {
        score: healthScore,
        status: healthScore >= 80 ? 'healthy' : healthScore >= 50 ? 'warning' : 'critical',
      },
      videos: {
        total: systemStats.totalVideos,
        totalViews: systemStats.totalViews,
        totalWatchTime: systemStats.totalWatchTime,
        averageWatchTimeMinutes: systemStats.totalViews > 0
          ? Math.round((systemStats.totalWatchTime / systemStats.totalViews) / 60 * 100) / 100
          : 0,
      },
      realtime: {
        concurrentViewers: realtimeViewers.total,
        activeVideos: realtimeViewers.byVideo.filter(v => v.viewers > 0).length,
        topVideos: realtimeViewers.byVideo.slice(0, 5),
      },
      processing: {
        queue: systemStats.processingQueue,
        errorRate: Math.round(systemStats.errorRate * 10000) / 100, // percentage
      },
      storage: {
        totalFiles: storageStats.totalFiles,
        totalSizeGB: Math.round(storageStats.totalSize / (1024 * 1024 * 1024) * 100) / 100,
        videoSizeGB: Math.round(storageStats.videoSize / (1024 * 1024 * 1024) * 100) / 100,
        orphanedFiles: storageStats.orphanedFiles,
        orphanedSizeMB: Math.round(storageStats.orphanedSize / (1024 * 1024) * 100) / 100,
      },
      topVideos: systemStats.topVideos.slice(0, 10),
    };
  }

  /**
   * Calculate system health score
   */
  private calculateHealthScore(
    systemStats: any,
    storageStats: any,
  ): number {
    let score = 100;

    // Deduct for high error rate
    if (systemStats.errorRate > 0.1) score -= 30;
    else if (systemStats.errorRate > 0.05) score -= 15;
    else if (systemStats.errorRate > 0.01) score -= 5;

    // Deduct for large processing queue
    const queueSize = systemStats.processingQueue.pending + systemStats.processingQueue.processing;
    if (queueSize > 100) score -= 20;
    else if (queueSize > 50) score -= 10;
    else if (queueSize > 20) score -= 5;

    // Deduct for many orphaned files
    const orphanRatio = storageStats.totalFiles > 0
      ? storageStats.orphanedFiles / storageStats.totalFiles
      : 0;
    if (orphanRatio > 0.2) score -= 15;
    else if (orphanRatio > 0.1) score -= 8;
    else if (orphanRatio > 0.05) score -= 3;

    return Math.max(0, Math.min(100, score));
  }
}
