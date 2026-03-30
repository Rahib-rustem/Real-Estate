import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { Media, Listing } from '@apartments/database';
import {
  MediaType,
  MediaUploadResponse,
  CompleteMediaUploadDto,
  Media as MediaTypeShared,
  ListingStatus,
} from '@apartments/shared';
import { DuplicateDetectionService } from '../listings/services/duplicate-detection.service';
import { ImageValidationService } from '../listings/services/image-validation.service';
import { FileValidationHelper } from './file-validation.helper';
import { apiServerOrigin } from '../config/public-urls';
import { getErrorMessage } from '../common/types/errors.types';
import { CdnHelper } from './cdn.helper';
import sharp from 'sharp';

@Injectable()
export class MediaService {
  private s3: AWS.S3;
  private bucketName: string;
  private cdnHelper: CdnHelper;

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectQueue('media-processing')
    private mediaQueue: Queue,
    @Inject(forwardRef(() => DuplicateDetectionService))
    private duplicateDetectionService: DuplicateDetectionService,
    @Inject(forwardRef(() => ImageValidationService))
    private imageValidationService: ImageValidationService,
    private readonly configService: ConfigService,
  ) {
    // Initialize S3 client (works with MinIO for local dev)
    // Note: MinIO is exposed on port 9010 in docker-compose, but internal port is 9000
    // For local dev, use 9010 (external port), for docker network use 9000
    const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9010';
    const s3Endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;
    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true, // Required for MinIO
      signatureVersion: 'v4',
    });
    this.bucketName = process.env.S3_BUCKET || 'apartments-media';

    // Initialize CDN helper
    this.cdnHelper = new CdnHelper(this.configService);
    if (this.cdnHelper.isCdnEnabled()) {
      console.log(`[MediaService] ✅ CDN enabled: ${this.cdnHelper.getCdnBaseUrl()}`);
    } else {
      console.log(`[MediaService] ℹ️  CDN disabled, using S3/MinIO direct URLs`);
    }

    // Ensure bucket exists (non-blocking, retry in background)
    this.ensureBucket().catch((error) => {
      const err = error as { code?: string };
      console.warn(
        `[MediaService] MinIO/S3 not available (${err.code || getErrorMessage(error)}). Media uploads will fail until MinIO is started.`,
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
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err.code === 'ECONNREFUSED' || err.code === 'NetworkingError') {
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
      } catch (createError: unknown) {
        const ce = createError as { code?: string };
        if (ce.code === 'ECONNREFUSED' || ce.code === 'NetworkingError') {
          throw createError;
        }
        // Bucket might already exist or other error
        console.warn(`[MediaService] Could not create bucket: ${getErrorMessage(createError)}`);
      }
    }
    await this.ensureBucketCors(this.bucketName);
    // Also set CORS on alternate bucket if it exists (start-minio creates "apartments")
    const altBucket = this.bucketName === 'apartments-media' ? 'apartments' : 'apartments-media';
    try {
      await this.s3.headBucket({ Bucket: altBucket }).promise();
      await this.ensureBucketCors(altBucket);
    } catch {
      // Alternate bucket doesn't exist, skip
    }
  }

  /**
   * Set CORS on MinIO bucket so browser can upload from different origins (e.g. localhost:9004).
   * Without this, direct PUT to pre-signed URLs fails with CORS error.
   */
  private async ensureBucketCors(bucket: string): Promise<void> {
    const origins = (process.env.S3_CORS_ORIGINS || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    if (origins.length === 0) {
      console.warn(
        "[MediaService] S3_CORS_ORIGINS is not set — MinIO CORS not updated. See apps/api/.env.example",
      );
      return;
    }
    try {
      await this.s3
        .putBucketCors({
          Bucket: bucket,
          CORSConfiguration: {
            CORSRules: [
              {
                AllowedHeaders: ['*'],
                AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
                AllowedOrigins: origins,
                ExposeHeaders: ['ETag'],
              },
            ],
          },
        })
        .promise();
      console.log(
        `[MediaService] MinIO bucket '${bucket}' CORS configured for origins: ${origins.join(', ')}`,
      );
    } catch (err: unknown) {
      const e = err as { code?: string };
      if (e.code === 'ECONNREFUSED' || e.code === 'NetworkingError') {
        throw err;
      }
      console.warn(
        `[MediaService] Could not set bucket CORS (uploads from browser may fail): ${getErrorMessage(err)}`,
      );
    }
  }

  async generateUploadUrl(
    listingId: string,
    type: MediaType,
    mimeType: string,
  ): Promise<MediaUploadResponse> {
    // Validate MIME type against allowed types for this media type
    FileValidationHelper.validateMimeType(mimeType, type);

    const mediaId = uuidv4();
    const fileExtension = FileValidationHelper.getFileExtension(mimeType);

    if (!fileExtension) {
      throw new BadRequestException({
        message: `Unsupported MIME type: ${mimeType}`,
        messageAz: `Dəstəklənməyən fayl tipi: ${mimeType}`,
        field: 'mimeType',
      });
    }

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
      meta: {
        mimeType: mimeType, // Store MIME type for validation
      } as Record<string, unknown>,
    });

    await this.mediaRepository.save(media);

    return {
      id: mediaId,
      uploadUrl,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };
  }

  /**
   * Upload image directly via API (proxy) - avoids CORS with MinIO.
   * Browser sends file to API, API uploads to S3.
   */
  async uploadImageDirect(
    listingId: string,
    buffer: Buffer,
    mimeType: string,
    isPrimary: boolean,
  ): Promise<Media> {
    FileValidationHelper.validateMimeType(mimeType, MediaType.IMAGE);

    const mediaId = uuidv4();
    const fileExtension = FileValidationHelper.getFileExtension(mimeType);
    if (!fileExtension) {
      throw new BadRequestException({
        message: `Unsupported MIME type: ${mimeType}`,
        messageAz: `Dəstəklənməyən fayl tipi: ${mimeType}`,
        field: 'mimeType',
      });
    }

    const key = `listings/${listingId}/${mediaId}${fileExtension}`;

    await this.s3
      .putObject({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
      .promise();

    const media = this.mediaRepository.create({
      id: mediaId,
      listingId,
      type: MediaType.IMAGE,
      url: `s3://${this.bucketName}/${key}`,
      isPrimary: false,
      meta: { mimeType } as Record<string, unknown>,
    });
    await this.mediaRepository.save(media);

    await this.completeUpload({
      mediaId,
      listingId,
      isPrimary,
    });

    return media;
  }

  async completeUpload(dto: CompleteMediaUploadDto): Promise<MediaTypeShared> {
    console.log(
      `[MediaService] completeUpload called for mediaId: ${dto.mediaId}, listingId: ${dto.listingId}`,
    );

    const media = await this.mediaRepository.findOne({
      where: { id: dto.mediaId, listingId: dto.listingId },
    });

    if (!media) {
      console.error(`[MediaService] Media not found: ${dto.mediaId}`);
      throw new NotFoundException('Media not found');
    }

    console.log(`[MediaService] Media found: type=${media.type}, url=${media.url}`);

    // Extract key from URL - handle both s3:// and different bucket names
    let key = media.url;
    if (key.startsWith('s3://')) {
      // Remove s3://bucket/ prefix
      key = key.replace(`s3://${this.bucketName}/`, '');
      // Also try without bucket name in case it's different
      if (key === media.url) {
        key = key.replace(/^s3:\/\/[^\/]+\//, '');
      }
    } else if (key.startsWith('http://') || key.startsWith('https://')) {
      // Extract from HTTP URL
      const urlMatch = key.match(/\/([^\/]+)\/(.+)$/);
      if (urlMatch && urlMatch[2]) {
        key = urlMatch[2];
      }
    }

    console.log(`[MediaService] Extracted key: ${key} from URL: ${media.url}`);

    // Generate public URL using CDN helper (uses CDN if enabled, otherwise S3/MinIO)
    const publicUrl = this.cdnHelper.getCdnUrl(key);

    console.log(
      `[MediaService] Public URL: ${publicUrl}, bucket: ${this.bucketName}, CDN: ${this.cdnHelper.isCdnEnabled() ? 'enabled' : 'disabled'}`,
    );

    // Update media with public URL
    // MIME type is already stored in media.meta from generateUploadUrl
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

    // CRITICAL: Generate image hash synchronously and check for duplicates BEFORE processing
    // This prevents duplicate listings from being published
    if (media.type === MediaType.IMAGE) {
      console.log(`[MediaService] Starting image duplicate check for media ${media.id}`);
      try {
        // Download image from S3 directly to generate hash (more reliable than public URL)
        let imageBuffer: Buffer | null = null;
        try {
          console.log(
            `[MediaService] Attempting to download from S3: bucket=${this.bucketName}, key=${key}`,
          );

          // Try primary bucket first
          try {
            const s3Object = await this.s3
              .getObject({
                Bucket: this.bucketName,
                Key: key,
              })
              .promise();
            imageBuffer = s3Object.Body as Buffer;
            console.log(
              `[MediaService] Successfully downloaded image from S3, size: ${imageBuffer.length} bytes`,
            );
          } catch (primaryError: unknown) {
            const pe = primaryError as { code?: string; statusCode?: number };
            // If primary bucket fails, try alternative bucket name
            if (pe?.code === 'NoSuchKey' || pe?.statusCode === 404) {
              const altBucketName =
                this.bucketName === 'apartments-media' ? 'apartments' : 'apartments-media';
              console.log(
                `[MediaService] Primary bucket failed, trying alternative bucket: ${altBucketName}`,
              );
              try {
                const s3Object = await this.s3
                  .getObject({
                    Bucket: altBucketName,
                    Key: key,
                  })
                  .promise();
                imageBuffer = s3Object.Body as Buffer;
                console.log(`[MediaService] Successfully downloaded from alternative bucket`);
              } catch (altError: unknown) {
                const ae = altError as { code?: string };
                console.error(
                  `[MediaService] Alternative bucket also failed:`,
                  ae?.code || getErrorMessage(altError),
                );
                // Also try without "apartments/" prefix in key
                const keyWithoutPrefix = key.replace(/^apartments\//, '');
                if (keyWithoutPrefix !== key) {
                  try {
                    console.log(`[MediaService] Trying key without prefix: ${keyWithoutPrefix}`);
                    const s3Object = await this.s3
                      .getObject({
                        Bucket: altBucketName,
                        Key: keyWithoutPrefix,
                      })
                      .promise();
                    imageBuffer = s3Object.Body as Buffer;
                    console.log(`[MediaService] Successfully downloaded with key without prefix`);
                  } catch (prefixError: unknown) {
                    console.error(`[MediaService] Key without prefix also failed`);
                  }
                }
              }
            } else {
              throw primaryError;
            }
          }
        } catch (s3Error: unknown) {
          const se = s3Error as { code?: string };
          console.error(
            `[MediaService] All S3 download attempts failed:`,
            se?.code || getErrorMessage(s3Error),
          );
          imageBuffer = null;
        }

        let imageHash: string | null = null;
        if (imageBuffer) {
          // SECURITY: Validate file content matches declared MIME type (prevents MIME spoofing)
          const declaredMimeType = media.meta?.mimeType || 'image/jpeg'; // Default fallback
          try {
            FileValidationHelper.validateFileContent(imageBuffer, declaredMimeType);
            FileValidationHelper.validateFileSize(imageBuffer.length, MediaType.IMAGE);
            console.log(`✅ File content validation passed for media ${media.id}`);
          } catch (validationError: unknown) {
            console.error(
              `❌ File validation failed for media ${media.id}:`,
              getErrorMessage(validationError),
            );
            // Delete invalid file from S3
            try {
              await this.s3.deleteObject({ Bucket: this.bucketName, Key: key }).promise();
            } catch (deleteError: unknown) {
              console.error('Failed to delete invalid file from S3:', getErrorMessage(deleteError));
            }
            // Delete media record
            await this.mediaRepository.remove(media);
            throw validationError;
          }

          // Generate hash from buffer directly (more reliable)
          imageHash = await this.generateImageHashFromBuffer(imageBuffer);
        } else {
          // Fallback: try public URL
          console.log(`Falling back to public URL for hash generation: ${publicUrl}`);
          imageHash = await this.imageValidationService.generateImageHash(publicUrl);
        }

        if (imageHash) {
          console.log(
            `✅ Generated image hash for media ${media.id}: ${imageHash.substring(0, 8)}...`,
          );
          media.imageHash = imageHash;
          await this.mediaRepository.save(media);

          // Get the listing to check phone number
          const listing = await this.listingRepository.findOne({
            where: { id: dto.listingId },
          });

          if (listing && listing.status !== ListingStatus.REJECTED) {
            // Get all image hashes for this listing (including the one we just added)
            const allMedia = await this.mediaRepository.find({
              where: { listingId: dto.listingId },
            });
            const imageHashes = allMedia.map((m) => m.imageHash).filter((h): h is string => !!h);

            console.log(`🔍 Checking ${imageHashes.length} image hashes for listing ${listing.id}`);

            if (imageHashes.length > 0) {
              const propertyDetails = listing.propertyDetails as
                | { contactPhone?: string }
                | undefined;
              const phoneNumber = propertyDetails?.contactPhone;

              console.log(
                `🔍 Checking duplicates for phone: ${phoneNumber}, hashes: ${imageHashes.map((h) => h.substring(0, 8)).join(', ')}`,
              );

              const duplicateCheck = await this.duplicateDetectionService.checkDuplicateImages(
                imageHashes,
                phoneNumber,
                listing.id, // Exclude current listing
              );

              console.log(
                `🔍 Duplicate check result: hasDuplicates=${duplicateCheck.hasDuplicates}, duplicateListings=${duplicateCheck.duplicateListings?.length || 0}`,
              );

              // Filter out the current listing from duplicates
              const otherDuplicateListings =
                duplicateCheck.duplicateListings?.filter(
                  (dupListing) => dupListing.id !== listing.id,
                ) || [];

              console.log(
                `🔍 Other duplicate listings (excluding current): ${otherDuplicateListings.length}`,
              );

              // If duplicate images found with same phone number in OTHER listings, reject immediately
              // Note: We check hasDuplicates first, then verify otherDuplicateListings.length > 0
              // This ensures we catch duplicates even if phone number matching has issues
              if (duplicateCheck.hasDuplicates) {
                if (otherDuplicateListings.length > 0) {
                  console.log(
                    `🔴 IMAGE DUPLICATE DETECTED in completeUpload! Rejecting listing ${listing.id}`,
                  );
                  console.log(
                    `🔴 Duplicate listing IDs: ${otherDuplicateListings.map((l) => l.id).join(', ')}`,
                  );
                  listing.status = ListingStatus.REJECTED;
                  listing.rejectionReason =
                    'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.';
                  await this.listingRepository.save(listing);

                  // Throw error to prevent further processing
                  throw new BadRequestException({
                    message:
                      'These images have already been used in another listing. Please edit your existing listing or upload new images.',
                    messageAz:
                      'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.',
                    field: 'media',
                  });
                } else if (phoneNumber) {
                  // If we found duplicate hashes but no matching phone listings, log a warning
                  // This might indicate existing images don't have hashes yet, or phone number format mismatch
                  console.warn(
                    `⚠️ Found duplicate image hashes but no matching phone listings for listing ${listing.id}. Phone: ${phoneNumber}`,
                  );
                  console.warn(
                    `⚠️ This might indicate existing listing images don't have hashes yet. Consider backfilling hashes.`,
                  );
                }
              }
            } else {
              console.log(
                `⚠️ No image hashes found for listing ${listing.id} - skipping duplicate check`,
              );
            }
          }
        } else {
          console.warn(
            `⚠️ Failed to generate image hash for media ${media.id} - duplicate check skipped`,
          );
        }
      } catch (error: unknown) {
        // If it's a BadRequestException (duplicate found), re-throw it
        if (error instanceof BadRequestException) {
          throw error;
        }
        // Log other errors but don't fail the upload
        console.error(`Error checking image duplicates in completeUpload:`, getErrorMessage(error));
      }
    }

    // Enqueue processing job (for thumbnails, NSFW check, etc.)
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
    } catch (error: unknown) {
      console.error('Error deleting from S3:', getErrorMessage(error));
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
      console.error(`[MediaService] Media not found for ID: ${mediaId}`);
      throw new NotFoundException(`Media not found for ID: ${mediaId}`);
    }

    console.log(`[MediaService] Fetching media ${mediaId}`);
    console.log(`[MediaService] Stored URL: ${media.url}`);
    console.log(`[MediaService] ListingId: ${media.listingId}`);
    console.log(`[MediaService] MimeType: ${media.meta?.mimeType || 'N/A'}`);

    // Check if this is a circular proxy URL (our own API endpoint)
    // This happens when media was created with a proxy URL instead of original URL
    const apiUrl = apiServerOrigin().replace(/^https?:\/\//, '');
    const isProxyUrl =
      (media.url.includes('/api/media/') || media.url.includes('/api/v1/media/')) &&
      media.url.includes(apiUrl);

    // Check if this is an external URL (not from our S3/MinIO)
    const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9010';
    const s3Endpoint = process.env.S3_ENDPOINT || `${minioHost}:${minioPort}`;
    const s3Port = process.env.S3_ENDPOINT?.split(':').pop() || '9010';
    const isExternalUrl =
      (media.url.startsWith('http://') || media.url.startsWith('https://')) &&
      !media.url.includes(s3Endpoint) &&
      !media.url.includes(`localhost:${s3Port}`) &&
      !media.url.includes('9010') && // MinIO external port
      !media.url.includes('9000') && // MinIO internal port (for docker network)
      !isProxyUrl &&
      !media.url.includes('apartments-media') && // Our bucket name
      !media.url.includes('apartments/'); // Alternative bucket name

    // If it's a proxy URL (circular reference), we can't fetch it - this is a data issue
    if (isProxyUrl) {
      console.error(
        `[getMediaStream] Circular reference detected: media ${mediaId} has proxy URL ${media.url}`,
      );
      throw new NotFoundException(
        `Media has invalid URL format. This media was created with a proxy URL instead of the original image URL.`,
      );
    }

    if (isExternalUrl) {
      // This is an external URL, proxy it directly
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
      } catch (error: unknown) {
        console.error(`Error fetching external media from ${media.url}:`, getErrorMessage(error));
        throw new NotFoundException(`Failed to fetch external media: ${getErrorMessage(error)}`);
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
      if (media.url.includes('/api/media/') || media.url.includes('/api/v1/media/')) {
        // This is a proxy URL, reconstruct the key from media ID and listing ID
        // Format: listings/{listingId}/{mediaId}.{ext}
        // We need to get the file extension from meta or try common extensions
        const fileExtension = media.meta?.mimeType
          ? FileValidationHelper.getFileExtension(media.meta.mimeType)
          : '.jpg'; // Default fallback
        key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
        console.log(`Reconstructed key from proxy URL: ${key}`);
      } else {
        // Extract key from MinIO/S3 public URL format: http://host/bucket/key
        // Handle patterns like:
        // - http://localhost:9000/apartments-media/listings/abc/123.jpg
        // - http://localhost:9010/apartments/listings/abc/123.jpg
        // - http://minio:9000/apartments-media/listings/abc/123.jpg

        // Try to extract bucket name and key
        // Pattern: http://host:port/bucket/key or http://host/bucket/key
        const urlPattern = /^https?:\/\/[^\/]+\/([^\/]+)\/(.+)$/;
        const urlMatch = media.url.match(urlPattern);

        if (urlMatch && urlMatch[2]) {
          // Found bucket and key
          const bucketInUrl = urlMatch[1];
          key = urlMatch[2]; // Get everything after bucket name
          console.log(`[MediaService] Extracted key from URL: bucket=${bucketInUrl}, key=${key}`);

          // If the bucket in URL doesn't match our configured bucket, try both
          // Some URLs might have 'apartments' but we use 'apartments-media'
          if (bucketInUrl !== this.bucketName && bucketInUrl === 'apartments') {
            // Try with the bucket from URL first, then fallback to configured bucket
            console.log(`[MediaService] URL has bucket '${bucketInUrl}', will try both buckets`);
          }
        } else {
          // Fallback: try simpler pattern (everything after last /)
          const simpleMatch = media.url.match(/\/([^\/]+\/[^\/].+)$/);
          if (simpleMatch && simpleMatch[1]) {
            // This might include bucket name, try to remove it
            const parts = simpleMatch[1].split('/');
            if (parts.length > 1 && (parts[0] === this.bucketName || parts[0] === 'apartments')) {
              // Remove bucket name
              key = parts.slice(1).join('/');
            } else {
              key = simpleMatch[1];
            }
            console.log(`[MediaService] Extracted key using simple pattern: ${key}`);
          } else {
            // Final fallback: reconstruct from media ID
            const fileExtension = media.meta?.mimeType
              ? FileValidationHelper.getFileExtension(media.meta.mimeType)
              : '.jpg';
            key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
            console.log(`[MediaService] Fallback: reconstructed key: ${key}`);
          }
        }
      }
    } else {
      // Unknown format, try to reconstruct
      const fileExtension = media.meta?.mimeType
        ? FileValidationHelper.getFileExtension(media.meta.mimeType)
        : '.jpg';
      key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
      console.log(`Unknown URL format, reconstructed key: ${key}`);
    }

    console.log(`[MediaService] Using S3 key: ${key}`);
    console.log(`[MediaService] Bucket: ${this.bucketName}`);
    const s3EndpointForLog =
      process.env.S3_ENDPOINT ||
      `http://${process.env.MINIO_HOST || 'localhost'}:${process.env.MINIO_PORT || process.env.S3_PORT || '9010'}`;
    console.log(`[MediaService] S3 Endpoint: ${s3EndpointForLog}`);

    try {
      // Get object from S3
      console.log(`[MediaService] Attempting S3 getObject...`);
      const object = await this.s3
        .getObject({
          Bucket: this.bucketName,
          Key: key,
        })
        .promise();
      console.log(`[MediaService] ✅ Successfully fetched from S3: ${object.ContentLength} bytes`);

      return {
        stream: object.Body as Buffer,
        contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
        contentLength: object.ContentLength || media.meta?.size,
      };
    } catch (error: unknown) {
      const err = error as { code?: string };
      console.error(`[MediaService] ❌ Error fetching from S3:`);
      console.error(`[MediaService] Error code: ${err.code}`);
      console.error(`[MediaService] Error message: ${getErrorMessage(error)}`);
      console.error(`[MediaService] Key tried: ${key}`);
      console.error(`[MediaService] Bucket: ${this.bucketName}`);

      // Handle connection errors
      if (
        err.code === 'NetworkingError' ||
        err.code === 'ECONNREFUSED' ||
        err.code === 'ENOTFOUND'
      ) {
        const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
        const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9010';
        const endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;
        console.error(`[MediaService] ❌ Cannot connect to MinIO/S3. Is MinIO running?`);
        console.error(`[MediaService] Endpoint: ${endpoint}`);
        throw new NotFoundException(
          `MinIO/S3 is not accessible. Please ensure MinIO is running. Error: ${getErrorMessage(error)}`,
        );
      }

      // If the first attempt failed, try alternative approaches
      if (err.code === 'NoSuchKey' || (err as { statusCode?: number }).statusCode === 404) {
        console.log(
          `[MediaService] File not found (NoSuchKey), trying alternative buckets and file extensions...`,
        );

        // Try alternative bucket first (some URLs point to 'apartments' but we use 'apartments-media')
        const altBucketName =
          this.bucketName === 'apartments-media' ? 'apartments' : 'apartments-media';
        try {
          console.log(`[MediaService] Trying alternative bucket: ${altBucketName}`);
          const object = await this.s3
            .getObject({
              Bucket: altBucketName,
              Key: key,
            })
            .promise();
          console.log(`[MediaService] ✅ Found media in alternative bucket: ${altBucketName}`);
          return {
            stream: object.Body as Buffer,
            contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
            contentLength: object.ContentLength || media.meta?.size,
          };
        } catch (altBucketError: unknown) {
          const abe = altBucketError as { code?: string };
          console.log(
            `[MediaService] Alternative bucket also failed: ${abe.code || getErrorMessage(altBucketError)}`,
          );
        }

        // Try alternative key patterns (different file extensions) in both buckets
        const alternativeKeys = [
          `listings/${media.listingId}/${mediaId}.jpg`,
          `listings/${media.listingId}/${mediaId}.png`,
          `listings/${media.listingId}/${mediaId}.webp`,
          `listings/${media.listingId}/${mediaId}.jpeg`,
        ].filter((altKey) => altKey !== key); // Remove the one we already tried

        // Try in primary bucket first
        for (const altKey of alternativeKeys) {
          try {
            console.log(`[MediaService] Trying alternative key in ${this.bucketName}: ${altKey}`);
            const object = await this.s3
              .getObject({
                Bucket: this.bucketName,
                Key: altKey,
              })
              .promise();
            console.log(`[MediaService] ✅ Found media with alternative key: ${altKey}`);
            return {
              stream: object.Body as Buffer,
              contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
              contentLength: object.ContentLength || media.meta?.size,
            };
          } catch (altError: unknown) {
            // Continue to next alternative
          }
        }

        // Try in alternative bucket with alternative keys
        for (const altKey of alternativeKeys) {
          try {
            console.log(`[MediaService] Trying alternative key in ${altBucketName}: ${altKey}`);
            const object = await this.s3
              .getObject({
                Bucket: altBucketName,
                Key: altKey,
              })
              .promise();
            console.log(
              `[MediaService] ✅ Found media with alternative key in ${altBucketName}: ${altKey}`,
            );
            return {
              stream: object.Body as Buffer,
              contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
              contentLength: object.ContentLength || media.meta?.size,
            };
          } catch (_altError: unknown) {
            // Continue to next alternative
          }
        }

        console.error(`[MediaService] ❌ All key patterns and buckets failed for media ${mediaId}`);
        throw new NotFoundException(`Media file not found: ${mediaId}`);
      }
      throw new NotFoundException(`Failed to fetch media from storage: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Generate image hash from buffer (more reliable than URL)
   */
  private async generateImageHashFromBuffer(imageBuffer: Buffer): Promise<string | null> {
    try {
      // Resize to 9x8 for dHash
      const resized = await sharp(imageBuffer)
        .resize(9, 8, { fit: 'fill' })
        .grayscale()
        .raw()
        .toBuffer();

      // Calculate difference hash
      let hash = '';
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const left = resized[row * 9 + col];
          const right = resized[row * 9 + col + 1];
          hash += left < right ? '1' : '0';
        }
      }

      // Convert binary to hex
      const hexHash = BigInt('0b' + hash)
        .toString(16)
        .padStart(16, '0');
      return hexHash;
    } catch (error: unknown) {
      console.error('Error generating image hash from buffer:', getErrorMessage(error));
      return null;
    }
  }
}
