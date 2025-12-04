import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from '@apartments/database';
// Media processing dependencies (sharp, ffmpeg) should be installed separately
// For now, this is a placeholder implementation

@Processor('media-processing')
@Injectable()
export class MediaProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaProcessor.name);

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    const { mediaId, listingId, type, url } = job.data;

    this.logger.log(`Processing media ${mediaId} of type ${type}`);

    try {
      const media = await this.mediaRepository.findOne({ where: { id: mediaId } });
      if (!media) {
        throw new Error(`Media ${mediaId} not found`);
      }

      if (type === 'image') {
        await this.processImage(media, url);
      } else if (type === 'video') {
        await this.processVideo(media, url);
      }

      this.logger.log(`Successfully processed media ${mediaId}`);
    } catch (error) {
      this.logger.error(`Error processing media ${mediaId}:`, error);
      throw error;
    }
  }

  private async processImage(media: Media, url: string): Promise<void> {
    // TODO: In production, implement:
    // 1. Download image from S3
    // 2. Use sharp to generate thumbnails (multiple sizes)
    // 3. Upload thumbnails back to S3
    // 4. Extract and store metadata (dimensions, file size)

    // For now, placeholder implementation
    const thumbnailUrl = url.replace(/\.(jpg|jpeg|png|webp)$/i, '_thumb.$1');

    media.thumbUrl = thumbnailUrl;
    media.meta = {
      ...media.meta,
      // In production, extract actual dimensions using sharp
      width: 1920,
      height: 1080,
    };

    await this.mediaRepository.save(media);
  }

  private async processVideo(media: Media, url: string): Promise<void> {
    // TODO: In production, implement:
    // 1. Download video from S3
    // 2. Use ffmpeg to extract thumbnail frame
    // 3. Use ffprobe to extract metadata (duration, resolution, codec)
    // 4. Upload thumbnail back to S3
    // 5. Store metadata

    // For now, placeholder implementation
    const thumbnailUrl = url.replace(/\.(mp4|webm)$/i, '_thumb.jpg');

    media.thumbUrl = thumbnailUrl;
    media.meta = {
      ...media.meta,
      duration: 0, // Extract from video using ffprobe in production
    };

    await this.mediaRepository.save(media);
  }
}

