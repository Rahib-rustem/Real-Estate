import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull } from 'typeorm';
import { Media, Listing } from '@apartments/database';
import * as AWS from 'aws-sdk';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * Storage tier configuration
 */
interface StorageTier {
  name: string;
  daysBeforeTransition: number;
  storageClass: string;
}

/**
 * Storage statistics
 */
export interface StorageStats {
  totalFiles: number;
  totalSize: number;
  videoCount: number;
  videoSize: number;
  imageCount: number;
  imageSize: number;
  orphanedFiles: number;
  orphanedSize: number;
  byStorageClass: Record<string, { count: number; size: number }>;
}

/**
 * Cleanup result
 */
export interface CleanupResult {
  deletedCount: number;
  freedSpace: number;
  errors: string[];
}

/**
 * Storage Lifecycle Service
 *
 * Manages video storage optimization:
 * - Automatic tiering (Standard -> IA -> Glacier)
 * - Cleanup of orphaned files
 * - Storage usage monitoring
 * - Lifecycle rule management
 */
@Injectable()
export class StorageLifecycleService implements OnModuleInit {
  private readonly logger = new Logger(StorageLifecycleService.name);
  private s3: AWS.S3;
  private bucketName: string;

  // Storage tiers with transition rules
  private readonly STORAGE_TIERS: StorageTier[] = [
    { name: 'STANDARD', daysBeforeTransition: 0, storageClass: 'STANDARD' },
    { name: 'STANDARD_IA', daysBeforeTransition: 30, storageClass: 'STANDARD_IA' },
    { name: 'GLACIER', daysBeforeTransition: 90, storageClass: 'GLACIER' },
  ];

  // Retention settings
  private readonly ORPHAN_RETENTION_DAYS = 7;
  private readonly FAILED_UPLOAD_RETENTION_HOURS = 24;
  private readonly DELETED_LISTING_RETENTION_DAYS = 30;

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
  ) {
    const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9000';
    const s3Endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;

    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });
    this.bucketName = process.env.S3_BUCKET || 'apartments-media';
  }

  async onModuleInit() {
    // Set up lifecycle rules on startup
    await this.setupLifecycleRules();
  }

  /**
   * Set up S3 lifecycle rules for automatic tiering
   */
  async setupLifecycleRules(): Promise<void> {
    const lifecycleEnabled = process.env.S3_LIFECYCLE_ENABLED === 'true';
    if (!lifecycleEnabled) {
      this.logger.debug('S3 lifecycle rules disabled');
      return;
    }

    try {
      const rules: AWS.S3.LifecycleRule[] = [
        // Transition videos to IA after 30 days
        {
          ID: 'video-to-ia',
          Status: 'Enabled',
          Filter: { Prefix: 'listings/' },
          Transitions: [
            {
              Days: 30,
              StorageClass: 'STANDARD_IA',
            },
          ],
        },
        // Delete incomplete multipart uploads after 7 days
        {
          ID: 'cleanup-incomplete-uploads',
          Status: 'Enabled',
          Filter: { Prefix: '' },
          AbortIncompleteMultipartUpload: {
            DaysAfterInitiation: 7,
          },
        },
        // Delete temp files after 1 day
        {
          ID: 'cleanup-temp-files',
          Status: 'Enabled',
          Filter: { Prefix: 'temp/' },
          Expiration: {
            Days: 1,
          },
        },
        // Transition HLS segments to IA after 7 days (frequently accessed initially)
        {
          ID: 'hls-to-ia',
          Status: 'Enabled',
          Filter: { Prefix: 'hls/' },
          Transitions: [
            {
              Days: 7,
              StorageClass: 'STANDARD_IA',
            },
          ],
        },
      ];

      await this.s3
        .putBucketLifecycleConfiguration({
          Bucket: this.bucketName,
          LifecycleConfiguration: { Rules: rules },
        })
        .promise();

      this.logger.log('S3 lifecycle rules configured successfully');
    } catch (error: unknown) {
      // MinIO might not support lifecycle rules
      this.logger.warn(`Failed to set lifecycle rules: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<StorageStats> {
    const stats: StorageStats = {
      totalFiles: 0,
      totalSize: 0,
      videoCount: 0,
      videoSize: 0,
      imageCount: 0,
      imageSize: 0,
      orphanedFiles: 0,
      orphanedSize: 0,
      byStorageClass: {},
    };

    try {
      // List all objects in bucket
      let continuationToken: string | undefined;
      const allObjects: AWS.S3.Object[] = [];

      do {
        const response = await this.s3
          .listObjectsV2({
            Bucket: this.bucketName,
            ContinuationToken: continuationToken,
          })
          .promise();

        if (response.Contents) {
          allObjects.push(...response.Contents);
        }
        continuationToken = response.NextContinuationToken;
      } while (continuationToken);

      // Get all media IDs from database
      const mediaRecords = await this.mediaRepository.find({
        select: ['id', 'url', 'type'],
      });
      const mediaUrls = new Set(mediaRecords.map((m) => this.extractS3Key(m.url)));

      // Analyze objects
      for (const obj of allObjects) {
        const key = obj.Key || '';
        const size = obj.Size || 0;
        const storageClass = obj.StorageClass || 'STANDARD';

        stats.totalFiles++;
        stats.totalSize += size;

        // Track by storage class
        if (!stats.byStorageClass[storageClass]) {
          stats.byStorageClass[storageClass] = { count: 0, size: 0 };
        }
        stats.byStorageClass[storageClass].count++;
        stats.byStorageClass[storageClass].size += size;

        // Check if video or image
        if (this.isVideoKey(key)) {
          stats.videoCount++;
          stats.videoSize += size;
        } else if (this.isImageKey(key)) {
          stats.imageCount++;
          stats.imageSize += size;
        }

        // Check if orphaned (not in database)
        if (!this.isSystemFile(key) && !mediaUrls.has(key)) {
          stats.orphanedFiles++;
          stats.orphanedSize += size;
        }
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to get storage stats: ${getErrorMessage(error)}`);
    }

    return stats;
  }

  /**
   * Clean up orphaned files
   * Runs daily at 3 AM
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupOrphanedFiles(): Promise<CleanupResult> {
    const result: CleanupResult = {
      deletedCount: 0,
      freedSpace: 0,
      errors: [],
    };

    const cleanupEnabled = process.env.STORAGE_CLEANUP_ENABLED === 'true';
    if (!cleanupEnabled) {
      this.logger.debug('Storage cleanup disabled');
      return result;
    }

    this.logger.log('Starting orphaned files cleanup...');

    try {
      // Get all media URLs from database
      const mediaRecords = await this.mediaRepository.find({
        select: ['url', 'thumbUrl'],
      });
      const validUrls = new Set<string>();

      for (const media of mediaRecords) {
        if (media.url) validUrls.add(this.extractS3Key(media.url));
        if (media.thumbUrl) validUrls.add(this.extractS3Key(media.thumbUrl));

        // Also include thumbnail variants
        const meta = media.meta as { thumbnails?: string[] };
        if (meta?.thumbnails) {
          for (const thumb of meta.thumbnails) {
            validUrls.add(this.extractS3Key(thumb));
          }
        }
      }

      // List all S3 objects
      let continuationToken: string | undefined;
      const orphanedKeys: { key: string; size: number }[] = [];
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.ORPHAN_RETENTION_DAYS);

      do {
        const response = await this.s3
          .listObjectsV2({
            Bucket: this.bucketName,
            ContinuationToken: continuationToken,
          })
          .promise();

        for (const obj of response.Contents || []) {
          const key = obj.Key || '';
          const lastModified = obj.LastModified;

          // Skip system files and recently created files
          if (this.isSystemFile(key)) continue;
          if (lastModified && lastModified > cutoffDate) continue;

          // Check if orphaned
          if (!validUrls.has(key)) {
            orphanedKeys.push({ key, size: obj.Size || 0 });
          }
        }

        continuationToken = response.NextContinuationToken;
      } while (continuationToken);

      // Delete orphaned files in batches
      const batchSize = 1000;
      for (let i = 0; i < orphanedKeys.length; i += batchSize) {
        const batch = orphanedKeys.slice(i, i + batchSize);

        try {
          await this.s3
            .deleteObjects({
              Bucket: this.bucketName,
              Delete: {
                Objects: batch.map((o) => ({ Key: o.key })),
              },
            })
            .promise();

          result.deletedCount += batch.length;
          result.freedSpace += batch.reduce((sum, o) => sum + o.size, 0);
        } catch (error: unknown) {
          result.errors.push(`Batch delete failed: ${getErrorMessage(error)}`);
        }
      }

      this.logger.log(
        `Cleanup completed: ${result.deletedCount} files deleted, ` +
          `${this.formatBytes(result.freedSpace)} freed`,
      );
    } catch (error: unknown) {
      this.logger.error(`Cleanup failed: ${getErrorMessage(error)}`);
      result.errors.push(getErrorMessage(error));
    }

    return result;
  }

  /**
   * Clean up media for deleted listings
   */
  async cleanupDeletedListingMedia(): Promise<CleanupResult> {
    const result: CleanupResult = {
      deletedCount: 0,
      freedSpace: 0,
      errors: [],
    };

    try {
      // Find media with deleted listings (listing no longer exists)
      const orphanedMedia = await this.mediaRepository
        .createQueryBuilder('media')
        .leftJoin('media.listing', 'listing')
        .where('listing.id IS NULL')
        .getMany();

      for (const media of orphanedMedia) {
        try {
          // Delete from S3
          const key = this.extractS3Key(media.url);
          const headResponse = await this.s3
            .headObject({
              Bucket: this.bucketName,
              Key: key,
            })
            .promise();

          await this.s3
            .deleteObject({
              Bucket: this.bucketName,
              Key: key,
            })
            .promise();

          // Delete thumbnails
          if (media.thumbUrl) {
            try {
              await this.s3
                .deleteObject({
                  Bucket: this.bucketName,
                  Key: this.extractS3Key(media.thumbUrl),
                })
                .promise();
            } catch {}
          }

          // Delete from database
          await this.mediaRepository.remove(media);

          result.deletedCount++;
          result.freedSpace += headResponse.ContentLength || 0;
        } catch (error: unknown) {
          result.errors.push(`Failed to delete media ${media.id}: ${getErrorMessage(error)}`);
        }
      }

      this.logger.log(`Deleted listing cleanup: ${result.deletedCount} files removed`);
    } catch (error: unknown) {
      this.logger.error(`Deleted listing cleanup failed: ${getErrorMessage(error)}`);
      result.errors.push(getErrorMessage(error));
    }

    return result;
  }

  /**
   * Clean up failed/incomplete uploads
   */
  async cleanupIncompleteUploads(): Promise<CleanupResult> {
    const result: CleanupResult = {
      deletedCount: 0,
      freedSpace: 0,
      errors: [],
    };

    try {
      // List incomplete multipart uploads
      const response = await this.s3
        .listMultipartUploads({
          Bucket: this.bucketName,
        })
        .promise();

      const cutoffDate = new Date();
      cutoffDate.setHours(cutoffDate.getHours() - this.FAILED_UPLOAD_RETENTION_HOURS);

      for (const upload of response.Uploads || []) {
        if (upload.Initiated && upload.Initiated < cutoffDate) {
          try {
            await this.s3
              .abortMultipartUpload({
                Bucket: this.bucketName,
                Key: upload.Key!,
                UploadId: upload.UploadId!,
              })
              .promise();

            result.deletedCount++;
            this.logger.debug(`Aborted incomplete upload: ${upload.Key}`);
          } catch (error: unknown) {
            result.errors.push(`Failed to abort upload ${upload.Key}: ${getErrorMessage(error)}`);
          }
        }
      }
    } catch (error: unknown) {
      this.logger.error(`Incomplete upload cleanup failed: ${getErrorMessage(error)}`);
      result.errors.push(getErrorMessage(error));
    }

    return result;
  }

  /**
   * Get storage usage for a listing
   */
  async getListingStorageUsage(listingId: string): Promise<{
    totalSize: number;
    mediaCount: number;
    breakdown: { type: string; count: number; size: number }[];
  }> {
    const media = await this.mediaRepository.find({
      where: { listingId },
    });

    const breakdown: Record<string, { count: number; size: number }> = {};
    let totalSize = 0;

    for (const m of media) {
      const type = m.type || 'unknown';
      const size = (m.meta as { size?: number })?.size || 0;

      if (!breakdown[type]) {
        breakdown[type] = { count: 0, size: 0 };
      }
      breakdown[type].count++;
      breakdown[type].size += size;
      totalSize += size;
    }

    return {
      totalSize,
      mediaCount: media.length,
      breakdown: Object.entries(breakdown).map(([type, data]) => ({
        type,
        ...data,
      })),
    };
  }

  /**
   * Helper: Extract S3 key from URL
   */
  private extractS3Key(url: string): string {
    if (!url) return '';
    if (url.startsWith('s3://')) {
      return url.replace(`s3://${this.bucketName}/`, '');
    }
    const match = url.match(/\/([^\/]+)\/(.+)$/);
    return match?.[2] || url;
  }

  /**
   * Helper: Check if key is a video file
   */
  private isVideoKey(key: string): boolean {
    return /\.(mp4|webm|mov|avi|mkv|m3u8|ts)$/i.test(key);
  }

  /**
   * Helper: Check if key is an image file
   */
  private isImageKey(key: string): boolean {
    return /\.(jpg|jpeg|png|gif|webp|avif)$/i.test(key);
  }

  /**
   * Helper: Check if key is a system file
   */
  private isSystemFile(key: string): boolean {
    return key.startsWith('temp/') || key.startsWith('.') || key === '';
  }

  /**
   * Helper: Format bytes to human readable
   */
  private formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let unitIndex = 0;
    let size = bytes;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }
}
