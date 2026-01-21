import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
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
import sharp from 'sharp';

@Injectable()
export class MediaService {
  private s3: AWS.S3;
  private bucketName: string;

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
  ) {
    // Initialize S3 client (works with MinIO for local dev)
    // Note: MinIO is exposed on port 9010 in docker-compose, but internal port is 9000
    // For local dev, use 9010 (external port), for docker network use 9000
    const s3Endpoint = process.env.S3_ENDPOINT || 'http://localhost:9010';
    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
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
    console.log(`[MediaService] completeUpload called for mediaId: ${dto.mediaId}, listingId: ${dto.listingId}`);
    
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
    
    // Try different bucket names (apartments vs apartments-media)
    // Use S3_PUBLIC_URL if set (for CDN), otherwise use S3_ENDPOINT
    // Default to port 9010 (MinIO external port) for local development
    const publicUrl = `${process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT || 'http://localhost:9010'}/${this.bucketName}/${key}`;
    
    console.log(`[MediaService] Public URL: ${publicUrl}, bucket: ${this.bucketName}`);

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

    // CRITICAL: Generate image hash synchronously and check for duplicates BEFORE processing
    // This prevents duplicate listings from being published
    if (media.type === MediaType.IMAGE) {
      console.log(`[MediaService] Starting image duplicate check for media ${media.id}`);
      try {
        // Download image from S3 directly to generate hash (more reliable than public URL)
        let imageBuffer: Buffer | null = null;
        try {
          console.log(`[MediaService] Attempting to download from S3: bucket=${this.bucketName}, key=${key}`);
          
          // Try primary bucket first
          try {
            const s3Object = await this.s3.getObject({
              Bucket: this.bucketName,
              Key: key,
            }).promise();
            imageBuffer = s3Object.Body as Buffer;
            console.log(`[MediaService] Successfully downloaded image from S3, size: ${imageBuffer.length} bytes`);
          } catch (primaryError: any) {
            // If primary bucket fails, try alternative bucket name
            if (primaryError?.code === 'NoSuchKey' || primaryError?.statusCode === 404) {
              const altBucketName = this.bucketName === 'apartments-media' ? 'apartments' : 'apartments-media';
              console.log(`[MediaService] Primary bucket failed, trying alternative bucket: ${altBucketName}`);
              try {
                const s3Object = await this.s3.getObject({
                  Bucket: altBucketName,
                  Key: key,
                }).promise();
                imageBuffer = s3Object.Body as Buffer;
                console.log(`[MediaService] Successfully downloaded from alternative bucket`);
              } catch (altError: any) {
                console.error(`[MediaService] Alternative bucket also failed:`, altError?.code || altError?.message);
                // Also try without "apartments/" prefix in key
                const keyWithoutPrefix = key.replace(/^apartments\//, '');
                if (keyWithoutPrefix !== key) {
                  try {
                    console.log(`[MediaService] Trying key without prefix: ${keyWithoutPrefix}`);
                    const s3Object = await this.s3.getObject({
                      Bucket: altBucketName,
                      Key: keyWithoutPrefix,
                    }).promise();
                    imageBuffer = s3Object.Body as Buffer;
                    console.log(`[MediaService] Successfully downloaded with key without prefix`);
                  } catch (prefixError) {
                    console.error(`[MediaService] Key without prefix also failed`);
                  }
                }
              }
            } else {
              throw primaryError;
            }
          }
        } catch (s3Error: any) {
          console.error(`[MediaService] All S3 download attempts failed:`, s3Error?.code || s3Error?.message);
          imageBuffer = null;
        }

        let imageHash: string | null = null;
        if (imageBuffer) {
          // Generate hash from buffer directly (more reliable)
          imageHash = await this.generateImageHashFromBuffer(imageBuffer);
        } else {
          // Fallback: try public URL
          console.log(`Falling back to public URL for hash generation: ${publicUrl}`);
          imageHash = await this.imageValidationService.generateImageHash(publicUrl);
        }

        if (imageHash) {
          console.log(`✅ Generated image hash for media ${media.id}: ${imageHash.substring(0, 8)}...`);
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
            const imageHashes = allMedia
              .map((m) => m.imageHash)
              .filter((h): h is string => !!h);

            console.log(`🔍 Checking ${imageHashes.length} image hashes for listing ${listing.id}`);

            if (imageHashes.length > 0) {
              const propertyDetails = listing.propertyDetails as any;
              const phoneNumber = propertyDetails?.contactPhone;

              console.log(`🔍 Checking duplicates for phone: ${phoneNumber}, hashes: ${imageHashes.map(h => h.substring(0, 8)).join(', ')}`);

              const duplicateCheck = await this.duplicateDetectionService.checkDuplicateImages(
                imageHashes,
                phoneNumber,
                listing.id, // Exclude current listing
              );

              console.log(`🔍 Duplicate check result: hasDuplicates=${duplicateCheck.hasDuplicates}, duplicateListings=${duplicateCheck.duplicateListings?.length || 0}`);

              // Filter out the current listing from duplicates
              const otherDuplicateListings = duplicateCheck.duplicateListings?.filter(
                (dupListing) => dupListing.id !== listing.id,
              ) || [];

              console.log(`🔍 Other duplicate listings (excluding current): ${otherDuplicateListings.length}`);

              // If duplicate images found with same phone number in OTHER listings, reject immediately
              // Note: We check hasDuplicates first, then verify otherDuplicateListings.length > 0
              // This ensures we catch duplicates even if phone number matching has issues
              if (duplicateCheck.hasDuplicates) {
                if (otherDuplicateListings.length > 0) {
                  console.log(
                    `🔴 IMAGE DUPLICATE DETECTED in completeUpload! Rejecting listing ${listing.id}`,
                  );
                  console.log(`🔴 Duplicate listing IDs: ${otherDuplicateListings.map(l => l.id).join(', ')}`);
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
              console.log(`⚠️ No image hashes found for listing ${listing.id} - skipping duplicate check`);
            }
          }
        } else {
          console.warn(`⚠️ Failed to generate image hash for media ${media.id} - duplicate check skipped`);
        }
      } catch (error: any) {
        // If it's a BadRequestException (duplicate found), re-throw it
        if (error instanceof BadRequestException) {
          throw error;
        }
        // Log other errors but don't fail the upload
        console.error(`Error checking image duplicates in completeUpload:`, error);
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
      console.error(`[MediaService] Media not found for ID: ${mediaId}`);
      throw new NotFoundException(`Media not found for ID: ${mediaId}`);
    }

    console.log(`[MediaService] Fetching media ${mediaId}`);
    console.log(`[MediaService] Stored URL: ${media.url}`);
    console.log(`[MediaService] ListingId: ${media.listingId}`);
    console.log(`[MediaService] MimeType: ${media.meta?.mimeType || 'N/A'}`);

    // Check if this is a circular proxy URL (our own API endpoint)
    // This happens when media was created with a proxy URL instead of original URL
    const isProxyUrl = media.url.includes('/api/media/') && media.url.includes(process.env.API_URL || 'localhost:9002');
    
    // Check if this is an external URL (not from our S3/MinIO)
    const s3Endpoint = process.env.S3_ENDPOINT || 'localhost:9010';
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
              ? this.getFileExtension(media.meta.mimeType)
              : '.jpg';
            key = `listings/${media.listingId}/${mediaId}${fileExtension}`;
            console.log(`[MediaService] Fallback: reconstructed key: ${key}`);
          }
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

    console.log(`[MediaService] Using S3 key: ${key}`);
    console.log(`[MediaService] Bucket: ${this.bucketName}`);
    console.log(`[MediaService] S3 Endpoint: ${process.env.S3_ENDPOINT || 'http://localhost:9000'}`);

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
    } catch (error: any) {
      console.error(`[MediaService] ❌ Error fetching from S3:`);
      console.error(`[MediaService] Error code: ${error.code}`);
      console.error(`[MediaService] Error message: ${error.message}`);
      console.error(`[MediaService] Key tried: ${key}`);
      console.error(`[MediaService] Bucket: ${this.bucketName}`);
      
      // Handle connection errors
      if (error.code === 'NetworkingError' || error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        const endpoint = process.env.S3_ENDPOINT || 'http://localhost:9010';
        console.error(`[MediaService] ❌ Cannot connect to MinIO/S3. Is MinIO running?`);
        console.error(`[MediaService] Endpoint: ${endpoint}`);
        throw new NotFoundException(
          `MinIO/S3 is not accessible. Please ensure MinIO is running. Error: ${error.message || 'Connection failed'}`,
        );
      }
      
      // If the first attempt failed, try alternative approaches
      if (error.code === 'NoSuchKey' || error.statusCode === 404) {
        console.log(`[MediaService] File not found (NoSuchKey), trying alternative buckets and file extensions...`);
        
        // Try alternative bucket first (some URLs point to 'apartments' but we use 'apartments-media')
        const altBucketName = this.bucketName === 'apartments-media' ? 'apartments' : 'apartments-media';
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
        } catch (altBucketError: any) {
          console.log(`[MediaService] Alternative bucket also failed: ${altBucketError.code || altBucketError.message}`);
        }
        
        // Try alternative key patterns (different file extensions) in both buckets
        const alternativeKeys = [
          `listings/${media.listingId}/${mediaId}.jpg`,
          `listings/${media.listingId}/${mediaId}.png`,
          `listings/${media.listingId}/${mediaId}.webp`,
          `listings/${media.listingId}/${mediaId}.jpeg`,
        ].filter(altKey => altKey !== key); // Remove the one we already tried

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
          } catch (altError: any) {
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
            console.log(`[MediaService] ✅ Found media with alternative key in ${altBucketName}: ${altKey}`);
            return {
              stream: object.Body as Buffer,
              contentType: object.ContentType || media.meta?.mimeType || 'application/octet-stream',
              contentLength: object.ContentLength || media.meta?.size,
            };
          } catch (altError: any) {
            // Continue to next alternative
          }
        }
        
        console.error(`[MediaService] ❌ All key patterns and buckets failed for media ${mediaId}`);
        throw new NotFoundException(`Media file not found: ${mediaId}`);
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
      const hexHash = BigInt('0b' + hash).toString(16).padStart(16, '0');
      return hexHash;
    } catch (error) {
      console.error('Error generating image hash from buffer:', error);
      return null;
    }
  }
}
