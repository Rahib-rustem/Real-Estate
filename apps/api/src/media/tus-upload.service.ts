import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import { ConfigService } from '@nestjs/config';
import { Media, Listing } from '@apartments/database';
import { MediaType, ListingStatus } from '@apartments/shared';
import { getErrorMessage } from '../common/types/errors.types';
import { FileValidationHelper } from './file-validation.helper';
import { CdnHelper } from './cdn.helper';

/**
 * TUS Upload Configuration
 */
export interface TusUploadInfo {
  id: string;
  listingId: string;
  mediaType: MediaType;
  mimeType: string;
  filename: string;
  size: number;
  offset: number;
  s3Key: string;
  s3UploadId?: string;
  parts?: { PartNumber: number; ETag: string }[];
  createdAt: Date;
  expiresAt: Date;
  metadata?: Record<string, string>;
}

/**
 * TUS Upload Service - Resumable uploads for large video files
 * Uses S3 multipart upload for files > 5MB
 */
@Injectable()
export class TusUploadService implements OnModuleInit {
  private readonly logger = new Logger(TusUploadService.name);
  private s3: AWS.S3;
  private bucketName: string;
  private cdnHelper: CdnHelper;
  private uploads: Map<string, TusUploadInfo> = new Map();

  readonly TUS_VERSION = '1.0.0';
  readonly TUS_EXTENSION = 'creation,creation-with-upload,termination';
  readonly CHUNK_SIZE = 5 * 1024 * 1024; // 5MB
  readonly MAX_SIZE = 500 * 1024 * 1024; // 500MB

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectQueue('media-processing')
    private mediaQueue: Queue,
    private readonly configService: ConfigService,
  ) {
    const minioHost = process.env.MINIO_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || '9010';
    const s3Endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;

    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });

    this.bucketName = process.env.S3_BUCKET || 'apartments-media';
    this.cdnHelper = new CdnHelper(this.configService);
  }

  async onModuleInit() {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      this.logger.log(`TUS: S3 bucket '${this.bucketName}' ready`);
    } catch (error: unknown) {
      if ((error as { code?: string }).code === 'NotFound') {
        await this.s3.createBucket({ Bucket: this.bucketName }).promise();
      }
    }
    setInterval(() => this.cleanupExpiredUploads(), 3600000);
  }

  async createUpload(
    listingId: string,
    mediaType: MediaType,
    mimeType: string,
    filename: string,
    size: number,
    metadata?: Record<string, string>,
  ): Promise<{ uploadId: string; uploadUrl: string; mediaId: string }> {
    FileValidationHelper.validateMimeType(mimeType, mediaType);

    if (size > this.MAX_SIZE) {
      throw new Error(`File too large. Max: ${this.MAX_SIZE / (1024 * 1024)}MB`);
    }

    const listing = await this.listingRepository.findOne({ where: { id: listingId } });
    if (!listing) throw new Error('Listing not found');
    if (listing.status === ListingStatus.REJECTED) {
      throw new Error('Cannot upload to rejected listing');
    }

    const uploadId = uuidv4();
    const mediaId = uuidv4();
    const ext = FileValidationHelper.getFileExtension(mimeType) || '.mp4';
    const s3Key = `listings/${listingId}/${mediaId}${ext}`;

    let s3UploadId: string | undefined;
    if (size > this.CHUNK_SIZE) {
      const multipart = await this.s3
        .createMultipartUpload({
          Bucket: this.bucketName,
          Key: s3Key,
          ContentType: mimeType,
        })
        .promise();
      s3UploadId = multipart.UploadId;
    }

    const uploadInfo: TusUploadInfo = {
      id: uploadId,
      listingId,
      mediaType,
      mimeType,
      filename,
      size,
      offset: 0,
      s3Key,
      s3UploadId,
      parts: [],
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 3600000),
      metadata: { ...metadata, mediaId },
    };

    this.uploads.set(uploadId, uploadInfo);

    const media = this.mediaRepository.create({
      id: mediaId,
      listingId,
      type: mediaType,
      url: `s3://${this.bucketName}/${s3Key}`,
      isPrimary: false,
      meta: { mimeType, originalName: filename, size, tusUploadId: uploadId } as Record<string, unknown>,
    });
    await this.mediaRepository.save(media);

    this.logger.log(`TUS: Created upload ${uploadId} for ${mediaType}`);

    return { uploadId, uploadUrl: `/api/v1/media/tus/${uploadId}`, mediaId };
  }

  async getUploadInfo(uploadId: string): Promise<TusUploadInfo | null> {
    return this.uploads.get(uploadId) || null;
  }

  async uploadChunk(
    uploadId: string,
    offset: number,
    chunk: Buffer,
  ): Promise<{ newOffset: number; complete: boolean }> {
    const info = this.uploads.get(uploadId);
    if (!info) throw new Error('Upload not found');
    if (offset !== info.offset) throw new Error(`Offset mismatch: expected ${info.offset}`);
    if (new Date() > info.expiresAt) {
      await this.cancelUpload(uploadId);
      throw new Error('Upload expired');
    }

    const newOffset = offset + chunk.length;

    if (info.s3UploadId) {
      const partNumber = Math.ceil(newOffset / this.CHUNK_SIZE);
      const result = await this.s3
        .uploadPart({
          Bucket: this.bucketName,
          Key: info.s3Key,
          UploadId: info.s3UploadId,
          PartNumber: partNumber,
          Body: chunk,
        })
        .promise();

      info.parts = info.parts || [];
      info.parts.push({ PartNumber: partNumber, ETag: result.ETag! });
    } else if (newOffset === info.size) {
      await this.s3
        .putObject({
          Bucket: this.bucketName,
          Key: info.s3Key,
          Body: chunk,
          ContentType: info.mimeType,
        })
        .promise();
    }

    info.offset = newOffset;
    this.uploads.set(uploadId, info);

    const complete = newOffset >= info.size;
    if (complete) await this.completeUpload(uploadId);

    return { newOffset, complete };
  }

  private async completeUpload(uploadId: string): Promise<void> {
    const info = this.uploads.get(uploadId);
    if (!info) throw new Error('Upload not found');

    if (info.s3UploadId && info.parts?.length) {
      await this.s3
        .completeMultipartUpload({
          Bucket: this.bucketName,
          Key: info.s3Key,
          UploadId: info.s3UploadId,
          MultipartUpload: {
            Parts: info.parts.sort((a, b) => a.PartNumber - b.PartNumber),
          },
        })
        .promise();
    }

    const mediaId = info.metadata?.mediaId;
    if (mediaId) {
      const media = await this.mediaRepository.findOne({ where: { id: mediaId } });
      if (media) {
        const publicUrl = this.cdnHelper.getCdnUrl(info.s3Key);
        media.url = publicUrl;
        media.meta = { ...media.meta, tusUploadId: undefined, uploadComplete: true } as Record<string, unknown>;
        await this.mediaRepository.save(media);

        // Parse video edits from metadata if provided
        let videoEdits;
        if (info.metadata?.videoEdits) {
          try {
            videoEdits = JSON.parse(info.metadata.videoEdits);
            const msg = `[TUS] Parsed videoEdits for ${mediaId}: ${JSON.stringify(videoEdits)}\n`;
            console.log(msg.trim());
            try {
              require('fs').appendFileSync(
                require('path').join(process.cwd(), 'video-debug.log'),
                `${new Date().toISOString()} ${msg}`,
              );
            } catch {}
          } catch (e: unknown) {
            const msg = `[TUS] Failed to parse video edits: ${getErrorMessage(e)}\n`;
            console.warn(msg.trim());
            try {
              require('fs').appendFileSync(
                require('path').join(process.cwd(), 'video-debug.log'),
                `${new Date().toISOString()} ${msg}`,
              );
            } catch {}
          }
        } else {
          const msg = `[TUS] No videoEdits in metadata for ${mediaId}. Keys: ${Object.keys(info.metadata || {}).join(', ')}\n`;
          console.log(msg.trim());
          try {
            require('fs').appendFileSync(
              require('path').join(process.cwd(), 'video-debug.log'),
              `${new Date().toISOString()} ${msg}`,
            );
          } catch {}
        }

        const jobData = {
          mediaId: media.id,
          listingId: info.listingId,
          type: info.mediaType,
          url: publicUrl,
          isVideo: info.mediaType === MediaType.VIDEO,
          videoEdits,
        };
        try {
          const job = await this.mediaQueue.add('process-media', jobData);
          const enqMsg = `[TUS] Job enqueued: jobId=${job.id} mediaId=${media.id} videoEdits=${JSON.stringify(videoEdits)}\n`;
          try {
            require('fs').appendFileSync(
              require('path').join(process.cwd(), 'video-debug.log'),
              `${new Date().toISOString()} ${enqMsg}`,
            );
          } catch {}
          this.logger.log(`TUS: Job ${job.id} enqueued for media ${media.id}`);
        } catch (queueErr: unknown) {
          const errMsg = `[TUS] Job add FAILED: ${getErrorMessage(queueErr)}\n`;
          try {
            require('fs').appendFileSync(
              require('path').join(process.cwd(), 'video-debug.log'),
              `${new Date().toISOString()} ${errMsg}`,
            );
          } catch {}
          this.logger.error(`TUS: Failed to enqueue job for media ${media.id}`, queueErr);
          throw queueErr;
        }
      }
    }

    this.uploads.delete(uploadId);
    this.logger.log(`TUS: Upload ${uploadId} completed`);
  }

  async cancelUpload(uploadId: string): Promise<void> {
    const info = this.uploads.get(uploadId);
    if (!info) return;

    if (info.s3UploadId) {
      try {
        await this.s3
          .abortMultipartUpload({
            Bucket: this.bucketName,
            Key: info.s3Key,
            UploadId: info.s3UploadId,
          })
          .promise();
      } catch (e: unknown) {
        /* ignore */
      }
    }

    try {
      await this.s3.deleteObject({ Bucket: this.bucketName, Key: info.s3Key }).promise();
    } catch (e: unknown) {
      /* ignore */
    }

    if (info.metadata?.mediaId) {
      await this.mediaRepository.delete({ id: info.metadata.mediaId });
    }

    this.uploads.delete(uploadId);
    this.logger.log(`TUS: Upload ${uploadId} cancelled`);
  }

  private async cleanupExpiredUploads(): Promise<void> {
    const now = new Date();
    for (const [id, info] of this.uploads.entries()) {
      if (now > info.expiresAt) await this.cancelUpload(id);
    }
  }

  getServerInfo() {
    return {
      version: this.TUS_VERSION,
      extensions: this.TUS_EXTENSION,
      maxSize: this.MAX_SIZE,
      chunkSize: this.CHUNK_SIZE,
    };
  }
}
