import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { EntityMediaController } from './entity-media.controller';
import { EntityMediaService } from './entity-media.service';
import { TusUploadController } from './tus-upload.controller';
import { TusUploadService } from './tus-upload.service';
import { VideoEditingService } from './video-editing.service';
import { VideoTranscodingService } from './video-transcoding.service';
import { HlsGeneratorService } from './hls-generator.service';
import { VideoStatusService } from './video-status.service';
import { CdnService } from './cdn.service';
import { StorageLifecycleService } from './storage-lifecycle.service';
import { UploadRateLimiterService } from './upload-rate-limiter.service';
import { VideoAnalyticsService } from './video-analytics.service';
import { VideoAnalyticsController } from './video-analytics.controller';
import { Media, Listing, Admin, BackgroundMusicTrack } from '@apartments/database';
import { MediaProcessor } from './media.processor';
import { BackgroundMusicService } from './background-music.service';
import { ListingsModule } from '../listings/listings.module';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Media, Listing, Admin, BackgroundMusicTrack]),
    BullModule.registerQueue({
      name: 'media-processing',
    }),
    forwardRef(() => ListingsModule),
    forwardRef(() => AdminModule),
  ],
  controllers: [MediaController, EntityMediaController, TusUploadController, VideoAnalyticsController],
  providers: [MediaService, EntityMediaService, MediaProcessor, TusUploadService, VideoEditingService, VideoTranscodingService, HlsGeneratorService, VideoStatusService, CdnService, StorageLifecycleService, UploadRateLimiterService, VideoAnalyticsService, BackgroundMusicService],
  exports: [MediaService, EntityMediaService, TusUploadService, VideoEditingService, VideoTranscodingService, HlsGeneratorService, VideoStatusService, CdnService, StorageLifecycleService, UploadRateLimiterService, VideoAnalyticsService, BackgroundMusicService],
})
export class MediaModule {}

