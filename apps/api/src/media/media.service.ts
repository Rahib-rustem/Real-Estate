import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { Media } from '@apartments/database';
import {
  MediaType,
  MediaUploadResponse,
  CompleteMediaUploadDto,
  Media as MediaTypeShared,
} from '@apartments/shared';

@Injectable()
export class MediaService {
  private s3: AWS.S3;
  private bucketName: string;

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectQueue('media-processing')
    private mediaQueue: Queue,
  ) {
    // Initialize S3 client (works with MinIO for local dev)
    this.s3 = new AWS.S3({
      endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true, // Required for MinIO
      signatureVersion: 'v4',
    });
    this.bucketName = process.env.S3_BUCKET || 'apartments-media';

    // Ensure bucket exists (non-blocking, retry in background)
    this.ensureBucket().catch((error) => {
      console.warn(
        `[MediaService] MinIO/S3 not available (${error.code || error.message}). Media uploads will fail until MinIO is started.`,
      );
      console.warn(
        `[MediaService] To start MinIO: docker-compose up -d minio (or start Docker Desktop)`,
      );
    });
  }

  private async ensureBucket(): Promise<void> {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      console.log(`[MediaService] MinIO bucket '${this.bucketName}' is ready`);
    } catch (error: any) {
      if (error.code === 'ECONNREFUSED' || error.code === 'NetworkingError') {
        // MinIO is not running, will retry on first use
        throw error;
      }
      // Bucket doesn't exist, create it
      try {
        await this.s3
          .createBucket({
            Bucket: this.bucketName,
          })
          .promise();
        console.log(`[MediaService] Created MinIO bucket '${this.bucketName}'`);
      } catch (createError: any) {
        if (createError.code === 'ECONNREFUSED' || createError.code === 'NetworkingError') {
          throw createError;
        }
        // Bucket might already exist or other error
        console.warn(`[MediaService] Could not create bucket: ${createError.message}`);
      }
    }
  }

  async generateUploadUrl(
    listingId: string,
    type: MediaType,
    mimeType: string,
  ): Promise<MediaUploadResponse> {
    // Validate listing exists (you might want to inject ListingsService)
    // For now, we'll create the media record and validate later

    const mediaId = uuidv4();
    const fileExtension = this.getFileExtension(mimeType);
    const key = `listings/${listingId}/${mediaId}${fileExtension}`;

    // Create presigned URL for upload
    const uploadUrl = this.s3.getSignedUrl('putObject', {
      Bucket: this.bucketName,
      Key: key,
      ContentType: mimeType,
      Expires: 3600, // 1 hour
    });

    // Create media record in PENDING state
    const media = this.mediaRepository.create({
      id: mediaId,
      listingId,
      type,
      url: `s3://${this.bucketName}/${key}`, // Temporary, will be updated after upload
      isPrimary: false,
    });

    await this.mediaRepository.save(media);

    return {
      id: mediaId,
      uploadUrl,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };
  }

  async completeUpload(dto: CompleteMediaUploadDto): Promise<MediaTypeShared> {
    const media = await this.mediaRepository.findOne({
      where: { id: dto.mediaId, listingId: dto.listingId },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Extract key from URL
    const key = media.url.replace(`s3://${this.bucketName}/`, '');
    const publicUrl = `${process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || 'http://localhost:9000'}/${this.bucketName}/${key}`;

    // Update media with public URL
    media.url = publicUrl;

    // If this is marked as primary, unset other primary media
    if (dto.isPrimary) {
      await this.mediaRepository.update(
        { listingId: dto.listingId, isPrimary: true },
        { isPrimary: false },
      );
      media.isPrimary = true;
    }

    await this.mediaRepository.save(media);

    // Enqueue processing job
    await this.mediaQueue.add('process-media', {
      mediaId: media.id,
      listingId: dto.listingId,
      type: media.type,
      url: publicUrl,
    });

    return media as MediaTypeShared;
  }

  async delete(mediaId: string, listingId: string): Promise<void> {
    const media = await this.mediaRepository.findOne({
      where: { id: mediaId, listingId },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Extract key and delete from S3
    const key = media.url.replace(/^https?:\/\/[^\/]+\/[^\/]+\//, '');
    try {
      await this.s3.deleteObject({ Bucket: this.bucketName, Key: key }).promise();
    } catch (error) {
      console.error('Error deleting from S3:', error);
    }

    await this.mediaRepository.remove(media);
  }

  /**
   * Generate presigned URL for reading a media file
   */
  async generatePresignedUrl(mediaId: string, expiresIn: number = 3600): Promise<string> {
    const media = await this.mediaRepository.findOne({
      where: { id: mediaId },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    // Extract key from URL (handle both s3:// and http:// formats)
    let key: string;
    if (media.url.startsWith('s3://')) {
      key = media.url.replace(`s3://${this.bucketName}/`, '');
    } else if (media.url.startsWith('http://') || media.url.startsWith('https://')) {
      // Extract key from public URL format: http://host/bucket/key
      // Handle different bucket names (apartments vs apartments-media)
      const urlMatch = media.url.match(/\/([^\/]+)\/(.+)$/);
      if (urlMatch && urlMatch[2]) {
        key = urlMatch[2]; // Get everything after bucket name
      } else {
        throw new BadRequestException('Invalid media URL format');
      }
    } else {
      throw new BadRequestException('Invalid media URL format');
    }

    // Generate presigned URL
    const presignedUrl = this.s3.getSignedUrl('getObject', {
      Bucket: this.bucketName,
      Key: key,
      Expires: expiresIn, // Default 1 hour
    });

    return presignedUrl;
  }

  /**
   * Get media file stream for proxy
   */
  async getMediaStream(mediaId: string) {
    const media = await this.mediaRepository.findOne({
      where: { id: mediaId },
    });

    if (!media) {
      console.error(`Media not found for ID: ${mediaId}`);
      throw new NotFoundException(`Media not found for ID: ${mediaId}`);
    }

    console.log(
      `Fetching media ${mediaId}, stored URL: ${media.url}, listingId: ${media.listingId}`,
    );

    // Check if this is a circular proxy URL (our own API endpoint)
    // This happens when media was created with a proxy URL instead of original URL
    const isProxyUrl = media.url.includes('/api/media/') && media.url.includes(process.env.API_URL || 'localhost:9002');
    
    // Check if this is an external URL (not from our S3/MinIO)
    const s3Endpoint = process.env.S3_ENDPOINT || 'localhost:9000';
    const isExternalUrl = 
      (media.url.startsWith('http://') || media.url.startsWith('https://')) &&
      !media.url.includes(s3Endpoint) &&
      !isProxyUrl &&
      !media.url.includes('apartments-media'); // Our bucket name

    // If it's a proxy URL (circular reference), we can't fetch it - this is a data issue
    if (isProxyUrl) {
      console.error(`[getMediaStream] Circular reference detected: media ${mediaId} has proxy URL ${media.url}`);
      throw new NotFoundException(
        `Media has invalid URL format. This media was created with a proxy URL instead of the original image URL.`,
      );
    }

    if (isExternalUrl) {
      // This is an external URL (e.g., from bina.az), proxy it directly
      try {
        const response = await axios.get(media.url, {
          responseType: 'arraybuffer',
          timeout: 5000, // 5 seconds - balanced timeout to prevent hanging while allowing legitimate requests
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
        });

        // Determine content type from response or URL
        let contentType = response.headers['content-type'] || 'image/jpeg';
        if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
          // Try to determine from URL extension
          if (media.url.match(/\.(jpg|jpeg)/i)) contentType = 'image/jpeg';
          else if (media.url.match(/\.png/i)) contentType = 'image/png';
          else if (media.url.match(/\.webp/i)) contentType = 'image/webp';
          else if (media.url.match(/\.gif/i)) contentType = 'image/gif';
          else contentType = 'image/jpeg'; // Default fallback
        }

        return {
          stream: Buffer.from(response.data),
          contentType,
          contentLength: response.headers['content-length'] || response.data.length,
        };
      } catch (error: any) {
        console.error(`Error fetching external media from ${media.url}:`, error.message);
        throw new NotFoundException(
          `Failed to fetch external media: ${error.message || 'Unable to fetch image'}`,
        );
      }
    }

    // Handle S3/MinIO URLs
    // Extract key from URL (handle both s3:// and http:// formats)
    let key: string;
    if (media.url.startsWith('s3://')) {
      key = media.url.replace(`s3://${this.bucketName}/`, '');
    } else if (media.url.startsWith('http://') || media.url.startsWith('https://')) {
      // Extract key from public URL format: http://host/bucket/key
      // Handle different bucket names and URL patterns
      if (media.url.includes('/api/media/')) {
        // This is a proxy URL, reconstruct the key from media ID and listing ID
        // Format: listings/{listingId}/{mediaId}.{ext}
        // We need to get the file extension from meta or try common extensions
        const fileExtension = media.meta?.mimeType
          ? this.getFileExtension(media.meta.mimeType)
          : '.jpg'; // Default fallback
        key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
        console.log(`Reconstructed key from proxy URL: ${key}`);
      } else {
        // Extract key from MinIO/S3 public URL format: http://host/bucket/key
        // Handle patterns like: http://localhost:9010/apartments/listings/.../file.jpg
        const urlMatch = media.url.match(/\/([^\/]+)\/(.+)$/);
        if (urlMatch && urlMatch[2]) {
          key = urlMatch[2]; // Get everything after bucket name
        } else {
          // Fallback: reconstruct from media ID
          const fileExtension = media.meta?.mimeType
            ? this.getFileExtension(media.meta.mimeType)
            : '.jpg';
          key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
          console.log(`Fallback: reconstructed key: ${key}`);
        }
      }
    } else {
      // Unknown format, try to reconstruct
      const fileExtension = media.meta?.mimeType
        ? this.getFileExtension(media.meta.mimeType)
        : '.jpg';
      key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
      console.log(`Unknown URL format, reconstructed key: ${key}`);
    }

    console.log(`Using S3 key: ${key}, bucket: ${this.bucketName}`);

    try {
      // Get object from S3
      const object = await this.s3
        .getObject({
          Bucket: this.bucketName,
          Key: key,
        })
        .promise();

      return {
        stream: object.Body as Buffer,
        contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
        contentLength: object.ContentLength || media.meta?.size,
      };
    } catch (error: any) {
      console.error(`Error fetching from S3 with key "${key}":`, error);
      // If the first attempt failed, try alternative key patterns
      if (error.code === 'NoSuchKey' || error.statusCode === 404) {
        // Try alternative key patterns
        const alternativeKeys = [
          `listings/${media.listingId}/${mediaId}.jpg`,
          `listings/${media.listingId}/${mediaId}.png`,
          `listings/${media.listingId}/${mediaId}.webp`,
        ];

        for (const altKey of alternativeKeys) {
          if (altKey === key) continue; // Skip the one we already tried
          try {
            console.log(`Trying alternative key: ${altKey}`);
            const object = await this.s3
              .getObject({
                Bucket: this.bucketName,
                Key: altKey,
              })
              .promise();
            console.log(`Found media with alternative key: ${altKey}`);
            return {
              stream: object.Body as Buffer,
              contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
              contentLength: object.ContentLength || media.meta?.size,
            };
          } catch (altError) {
            // Continue to next alternative
          }
        }
      }
      throw new NotFoundException(
        `Failed to fetch media from storage: ${error.message || 'File not found in S3'}`,
      );
    }
  }

  private getFileExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'application/pdf': '.pdf',
    };
    return extensions[mimeType] || '';
  }
}
