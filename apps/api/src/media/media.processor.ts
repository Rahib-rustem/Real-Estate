import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media, Listing } from '@apartments/database';
import * as AWS from 'aws-sdk';
import sharp from 'sharp';
import { Readable } from 'stream';
import { promisify } from 'util';
import { exec } from 'child_process';
import * as fs from 'fs/promises';
import * as path from 'path';
import { NSFWDetectionService } from '../listings/services/nsfw-detection.service';
import { ImageValidationService } from '../listings/services/image-validation.service';
import { DuplicateDetectionService } from '../listings/services/duplicate-detection.service';
import { VideoEditingService, VideoEditOptions } from './video-editing.service';
import { VideoTranscodingService } from './video-transcoding.service';
import { VideoStatusService, VideoProcessingStatus } from './video-status.service';
import { FileValidationHelper } from './file-validation.helper';
import { ListingStatus, MediaType } from '@apartments/shared';
import { getErrorMessage } from '../common/types/errors.types';
import { BackgroundMusicService } from './background-music.service';

const execPromise = promisify(exec);

@Processor('media-processing')
@Injectable()
export class MediaProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaProcessor.name);
  private s3: AWS.S3;
  private bucketName: string;

  constructor(
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    private readonly nsfwDetectionService: NSFWDetectionService,
    private readonly imageValidationService: ImageValidationService,
    private readonly duplicateDetectionService: DuplicateDetectionService,
    private readonly videoEditingService: VideoEditingService,
    private readonly videoTranscodingService: VideoTranscodingService,
    private readonly videoStatusService: VideoStatusService,
    private readonly bgmService: BackgroundMusicService,
  ) {
    super();

    // Initialize S3 client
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

  async process(job: Job): Promise<void> {
    const { mediaId, listingId, type, url, videoEdits, isVideo } = job.data;

    const startMsg = `[MediaProcessor] JOB START mediaId=${mediaId} type=${type} isVideo=${isVideo} videoEdits=${JSON.stringify(videoEdits)}\n`;
    try {
      require('fs').appendFileSync(
        require('path').join(process.cwd(), 'video-debug.log'),
        `${new Date().toISOString()} ${startMsg}`,
      );
    } catch {}
    this.logger.log(`Processing media ${mediaId} of type ${type}`);

    try {
      const media = await this.mediaRepository.findOne({ where: { id: mediaId } });
      if (!media) {
        throw new Error(`Media ${mediaId} not found`);
      }

      if (type === 'image') {
        await this.processImage(media, url);
      } else if (type === 'video' || isVideo) {
        await this.processVideo(media, url, videoEdits);
      }

      this.logger.log(`Successfully processed media ${mediaId}`);
    } catch (error) {
      this.logger.error(`Error processing media ${mediaId}:`, error);
      throw error;
    }
  }

  private async processImage(media: Media, url: string): Promise<void> {
    try {
      // Extract S3 key from URL
      const key = this.extractS3Key(url);

      // 1. Download image from S3
      const imageBuffer = await this.downloadFromS3(key);

      // SECURITY: Validate file content matches declared MIME type (prevents MIME spoofing)
      const declaredMimeType = media.meta?.mimeType || 'image/jpeg'; // Default fallback
      try {
        FileValidationHelper.validateFileContent(imageBuffer, declaredMimeType);
        FileValidationHelper.validateFileSize(imageBuffer.length, MediaType.IMAGE);
        this.logger.log(`✅ Image file content validation passed for media ${media.id}`);
      } catch (validationError: unknown) {
        this.logger.error(
          `❌ Image validation failed for media ${media.id}:`,
          getErrorMessage(validationError),
        );
        // Delete invalid file from S3
        try {
          await this.s3.deleteObject({ Bucket: this.bucketName, Key: key }).promise();
        } catch (deleteError) {
          this.logger.error('Failed to delete invalid image from S3:', deleteError);
        }
        // Delete media record
        await this.mediaRepository.remove(media);
        throw validationError;
      }

      // 2. NSFW Detection (NEW - AI-powered content moderation)
      this.logger.log(`Running NSFW detection on image ${media.id}...`);
      const nsfwResult = await this.nsfwDetectionService.checkImage(url);

      if (!nsfwResult.isSafe) {
        this.logger.warn(
          `⚠️ UNSAFE IMAGE DETECTED for media ${media.id}: ${nsfwResult.detectedCategories.join(', ')}`,
        );

        // Auto-reject the associated listing
        const listing = await this.listingRepository.findOne({
          where: { id: media.listingId },
        });

        if (listing) {
          listing.status = 'rejected' as import('@apartments/shared').ListingStatus;
          listing.rejectionReason = 'Uyğunsuz şəkil aşkar edildi / Inappropriate image detected';
          await this.listingRepository.save(listing);

          this.logger.warn(`Listing ${media.listingId} auto-rejected due to inappropriate image`);
        }

        // Mark media for deletion or flagging
        await this.mediaRepository.remove(media);

        throw new Error(
          `Inappropriate image detected: ${nsfwResult.detectedCategories.join(', ')}`,
        );
      }

      this.logger.log(`✅ Image ${media.id} passed NSFW check`);

      // 3. Extract metadata using sharp
      const imageMetadata = await sharp(imageBuffer).metadata();

      // 4. Generate thumbnails (multiple sizes)
      const thumbnailSizes = [
        { width: 150, height: 150, suffix: '_thumb_150' },
        { width: 300, height: 300, suffix: '_thumb_300' },
        { width: 800, height: 600, suffix: '_thumb_800' },
      ];

      const thumbnailUrls: string[] = [];

      for (const size of thumbnailSizes) {
        const thumbnailBuffer = await sharp(imageBuffer)
          .resize(size.width, size.height, {
            fit: 'cover',
            position: 'center',
          })
          .jpeg({ quality: 85 })
          .toBuffer();

        // Upload thumbnail to S3
        const thumbnailKey = key.replace(/(\.[^.]+)$/, `${size.suffix}$1`);
        await this.uploadToS3(thumbnailKey, thumbnailBuffer, 'image/jpeg');

        const thumbnailUrl = `${process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT}/${this.bucketName}/${thumbnailKey}`;
        thumbnailUrls.push(thumbnailUrl);
      }

      // 5. Generate image hash for duplicate detection (industry standard)
      // If hash already exists (from completeUpload), use it; otherwise generate it
      let imageHash: string | null = media.imageHash || null;
      if (!imageHash) {
        try {
          imageHash = await this.imageValidationService.generateImageHash(url);
          if (imageHash) {
            media.imageHash = imageHash;
            // Save hash immediately so it's available for duplicate checking
            await this.mediaRepository.save(media);
            this.logger.log(
              `Generated image hash for media ${media.id}: ${imageHash.substring(0, 8)}...`,
            );
          }
        } catch (error) {
          this.logger.warn(`Failed to generate image hash for media ${media.id}:`, error);
          // Don't fail the upload if hash generation fails
        }
      } else {
        this.logger.log(
          `Using existing image hash for media ${media.id}: ${imageHash.substring(0, 8)}...`,
        );
      }

      // 5.5. Check for duplicate images (industry standard: same images = duplicate listing)
      // This is the critical check since images are uploaded AFTER listing creation
      if (imageHash) {
        try {
          // Get the listing to check phone number
          const listing = await this.listingRepository.findOne({
            where: { id: media.listingId },
          });

          if (listing && listing.status !== ListingStatus.REJECTED) {
            // Get all image hashes for this listing
            const allMedia = await this.mediaRepository.find({
              where: { listingId: media.listingId },
            });
            const imageHashes = allMedia.map((m) => m.imageHash).filter((h): h is string => !!h);

            if (imageHashes.length > 0) {
              const propertyDetails = listing.propertyDetails as
                | { contactPhone?: string }
                | undefined;
              const phoneNumber = propertyDetails?.contactPhone;

              const duplicateCheck = await this.duplicateDetectionService.checkDuplicateImages(
                imageHashes,
                phoneNumber,
                listing.id, // Exclude current listing
              );

              // Filter out the current listing from duplicates (it will have the same images)
              // Note: This is now redundant since checkDuplicateImages excludes it, but keeping for safety
              const otherDuplicateListings =
                duplicateCheck.duplicateListings?.filter(
                  (dupListing) => dupListing.id !== listing.id,
                ) || [];

              // If duplicate images found with same phone number in OTHER listings, reject the listing
              if (duplicateCheck.hasDuplicates && otherDuplicateListings.length > 0) {
                this.logger.warn(
                  `🔴 IMAGE DUPLICATE DETECTED! Rejecting listing ${listing.id} due to duplicate images`,
                );
                listing.status = ListingStatus.REJECTED;
                listing.rejectionReason =
                  'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.';
                await this.listingRepository.save(listing);
                this.logger.warn(`Listing ${listing.id} rejected due to duplicate images`);
              }
            }
          }
        } catch (error) {
          // Log error but don't fail image processing
          this.logger.error(`Error checking image duplicates for media ${media.id}:`, error);
        }
      }

      // 6. Update media record with metadata
      media.thumbUrl = thumbnailUrls[0]; // Use smallest thumbnail
      media.meta = {
        ...media.meta,
        width: imageMetadata.width,
        height: imageMetadata.height,
        size: imageBuffer.length,
        mimeType: `image/${imageMetadata.format}`,
        thumbnails: thumbnailUrls,
      } as Record<string, unknown>;

      await this.mediaRepository.save(media);
      this.logger.log(`Processed image ${media.id}: ${thumbnailUrls.length} thumbnails generated`);
    } catch (error) {
      this.logger.error(`Error processing image ${media.id}:`, error);
      throw error;
    }
  }

  private async processVideo(
    media: Media,
    url: string,
    videoEdits?: VideoEditOptions,
  ): Promise<void> {
    const fsSync = require('fs');
    let tempVideoPath: string | null = null;
    let editedVideoPath: string | null = null;

    // Initialize video status tracking
    await this.videoStatusService.initializeStatus(media.id, media.listingId);

    try {
      // Extract S3 key from URL
      const key = this.extractS3Key(url);
      try {
        require('fs').appendFileSync(
          require('path').join(process.cwd(), 'video-debug.log'),
          `${new Date().toISOString()} [MediaProcessor] Video ${media.id} url=${url} key=${key}\n`,
        );
      } catch {}

      // Step 1: Validating
      await this.videoStatusService.updateStatus(
        media.id,
        VideoProcessingStatus.VALIDATING,
        'Video faylı yoxlanılır...',
      );

      // 1. Download video from S3
      const videoBuffer = await this.downloadFromS3(key);

      // SECURITY: Validate file content matches declared MIME type
      const declaredMimeType = media.meta?.mimeType || 'video/mp4';
      try {
        FileValidationHelper.validateFileContent(videoBuffer, declaredMimeType);
        FileValidationHelper.validateFileSize(videoBuffer.length, MediaType.VIDEO);
        this.logger.log(`✅ Video file content validation passed for media ${media.id}`);
      } catch (validationError: unknown) {
        const vMsg = getErrorMessage(validationError);
        this.logger.error(`❌ Video validation failed for media ${media.id}:`, vMsg);
        await this.videoStatusService.markFailed(media.id, vMsg);
        try {
          await this.s3.deleteObject({ Bucket: this.bucketName, Key: key }).promise();
        } catch (deleteError) {
          this.logger.error('Failed to delete invalid video from S3:', deleteError);
        }
        await this.mediaRepository.remove(media);
        throw validationError;
      }

      // Save video temporarily for processing
      const tempDir = '/tmp';
      tempVideoPath = `${tempDir}/${media.id}_original.mp4`;
      fsSync.writeFileSync(tempVideoPath, videoBuffer);

      // Step 2: Moderating (content check)
      await this.videoStatusService.updateStatus(
        media.id,
        VideoProcessingStatus.MODERATING,
        'Məzmun yoxlanılır...',
      );

      // TODO: Add video moderation here when EnhancedVideoModerationService is integrated
      // For now, we skip moderation step and continue

      // Step 3: Editing
      let processedVideoPath = tempVideoPath;

      const hasEdits = videoEdits && this.hasVideoEdits(videoEdits);
      const msg = `[MediaProcessor] Video ${media.id}: videoEdits=${JSON.stringify(videoEdits)} hasVideoEdits=${hasEdits}\n`;
      console.log(msg.trim());
      try {
        require('fs').appendFileSync(
          require('path').join(process.cwd(), 'video-debug.log'),
          `${new Date().toISOString()} ${msg}`,
        );
      } catch {}

      if (videoEdits && hasEdits) {
        await this.videoStatusService.updateStatus(
          media.id,
          VideoProcessingStatus.EDITING,
          'Video redaktə edilir...',
        );

        // Resolve addMusic -> pick random URL from config
        const resolvedEdits = { ...videoEdits };
        if (resolvedEdits.addMusic && !resolvedEdits.musicUrl && !resolvedEdits.musicPath) {
          try {
            resolvedEdits.musicUrl = await this.bgmService.getRandomTrackUrl();
            resolvedEdits.muteOriginal = true; // Default: replace original with music
            this.logger.log(`🎵 Using background music from: ${resolvedEdits.musicUrl}`);
          } catch (err: unknown) {
            this.logger.warn(`Could not get background music: ${getErrorMessage(err)}`);
            delete resolvedEdits.addMusic;
            delete resolvedEdits.musicUrl;
            delete resolvedEdits.muteOriginal;
          }
        }

        // Validate music URL is reachable before passing to FFmpeg
        const musicUrl = resolvedEdits.musicUrl || resolvedEdits.musicPath;
        if (musicUrl && !resolvedEdits.musicPath) {
          const isReachable = await this.videoEditingService.validateMusicUrl(musicUrl);
          if (!isReachable) {
            this.logger.warn(`🎵 Music URL unreachable, proceeding without music: ${musicUrl}`);
            delete resolvedEdits.musicUrl;
            delete resolvedEdits.addMusic;
            // If muteOriginal was only set because of music, restore it
            if (resolvedEdits.muteOriginal && !videoEdits.muteOriginal) {
              resolvedEdits.muteOriginal = false;
            }
          }
        }

        this.logger.log(`🎬 Applying video edits to ${media.id}: ${JSON.stringify(resolvedEdits)}`);

        try {
          editedVideoPath = await this.videoEditingService.applyEdits(tempVideoPath, resolvedEdits);
          processedVideoPath = editedVideoPath;
          this.logger.log(`✅ Video edits applied successfully for ${media.id}`);

          // Upload edited video back to S3 (replace original) - ONLY edited video, never original
          const editedBuffer = fsSync.readFileSync(editedVideoPath);
          await this.uploadToS3(key, editedBuffer, 'video/mp4');
          this.logger.log(`✅ Edited video uploaded to S3 for ${media.id}`);

          // Cache-bust URL so browsers fetch edited video, not cached original
          const baseUrl = media.url || '';
          const separator = baseUrl.includes('?') ? '&' : '?';
          media.url = `${baseUrl}${separator}v=${Date.now()}`;
        } catch (editError: unknown) {
          const errLog = `[MediaProcessor] applyEdits FAILED for ${media.id}: ${getErrorMessage(editError)}\n${editError instanceof Error ? editError.stack : undefined}\n`;
          try {
            require('fs').appendFileSync(
              require('path').join(process.cwd(), 'video-debug.log'),
              `${new Date().toISOString()} ${errLog}`,
            );
          } catch {}
          this.logger.error(
            `❌ Failed to apply video edits for ${media.id}:`,
            getErrorMessage(editError),
          );
          // Keep the original video as fallback instead of deleting it
          this.logger.warn(`⚠️ Using original video as fallback for ${media.id}`);
          media.meta = {
            ...media.meta,
            editsApplied: false,
            editError: getErrorMessage(editError),
          } as Record<string, unknown>;
          // Don't throw - continue with original video for thumbnail generation etc.
        }
      }

      // Step 4: Transcoding (if enabled)
      const enableTranscoding = process.env.VIDEO_TRANSCODING_ENABLED === 'true';
      if (enableTranscoding) {
        await this.videoStatusService.updateStatus(
          media.id,
          VideoProcessingStatus.TRANSCODING,
          'Video transkodlaşdırılır...',
        );

        try {
          this.logger.log(`🎬 Transcoding video ${media.id} to web format...`);
          const transcodedPath =
            await this.videoTranscodingService.transcodeForWeb(processedVideoPath);

          // Replace original with transcoded version
          const transcodedBuffer = fsSync.readFileSync(transcodedPath);
          await this.uploadToS3(key, transcodedBuffer, 'video/mp4');

          processedVideoPath = transcodedPath;
          this.logger.log(`✅ Video ${media.id} transcoded successfully`);

          // Clean up temp transcoded file
          try {
            fsSync.unlinkSync(transcodedPath);
          } catch {}
        } catch (transcodeError: unknown) {
          this.logger.warn(
            `Transcoding failed for ${media.id}: ${getErrorMessage(transcodeError)}`,
          );
          // Continue with original video
        }
      }

      // Step 5: Generate HLS (if enabled)
      const enableHls = process.env.VIDEO_HLS_ENABLED === 'true';
      if (enableHls) {
        await this.videoStatusService.updateStatus(
          media.id,
          VideoProcessingStatus.GENERATING_HLS,
          'HLS yaradılır...',
        );
        // TODO: Generate HLS segments when HlsGeneratorService is fully integrated
      }

      // Step 6: Generate Thumbnails
      await this.videoStatusService.updateStatus(
        media.id,
        VideoProcessingStatus.GENERATING_THUMBNAILS,
        'Önizləmə şəkilləri yaradılır...',
      );

      const tempThumbnailPath = `${tempDir}/${media.id}_thumb.jpg`;
      try {
        await execPromise(
          `ffmpeg -y -i ${processedVideoPath} -ss 00:00:02 -vframes 1 -vf scale=800:600 ${tempThumbnailPath}`,
        );

        const thumbnailBuffer = fsSync.readFileSync(tempThumbnailPath);
        const thumbnailKey = key.replace(/\.(mp4|webm|mov)$/i, '_thumb.jpg');
        await this.uploadToS3(thumbnailKey, thumbnailBuffer, 'image/jpeg');

        const thumbnailUrl = `${process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT}/${this.bucketName}/${thumbnailKey}`;
        media.thumbUrl = thumbnailUrl;
        this.logger.log(`✅ Thumbnail generated for ${media.id}`);
      } catch (error: unknown) {
        this.logger.warn(
          `Could not extract thumbnail from video ${media.id}: ${getErrorMessage(error)}`,
        );
      }

      // Extract video metadata
      try {
        const { stdout } = await execPromise(
          `ffprobe -v quiet -print_format json -show_format -show_streams ${processedVideoPath}`,
        );
        const metadata = JSON.parse(stdout);
        const videoStream = metadata.streams?.find((s: { codec_type?: string }) => s.codec_type === 'video');

        const editedSize = editedVideoPath
          ? fsSync.statSync(editedVideoPath).size
          : videoBuffer.length;

        media.meta = {
          ...media.meta,
          duration: parseFloat(metadata.format?.duration || 0),
          width: videoStream?.width,
          height: videoStream?.height,
          size: editedSize,
          editsApplied: !!editedVideoPath,
          processingStatus: 'completed',
        } as Record<string, unknown>;
      } catch (error: unknown) {
        this.logger.warn(
          `Could not extract metadata from video ${media.id}: ${getErrorMessage(error)}`,
        );
      }

      await this.mediaRepository.save(media);

      // Mark as completed
      await this.videoStatusService.markCompleted(media.id);
      this.logger.log(`✅ Processed video ${media.id}`);
    } catch (error: unknown) {
      const errMsg = `[MediaProcessor] Video ${media.id} FAILED: ${getErrorMessage(error)}\n`;
      try {
        require('fs').appendFileSync(
          require('path').join(process.cwd(), 'video-debug.log'),
          `${new Date().toISOString()} ${errMsg}`,
        );
      } catch {}
      this.logger.error(`Error processing video ${media.id}:`, error);
      await this.videoStatusService.markFailed(media.id, getErrorMessage(error));
      throw error;
    } finally {
      // Clean up temp files
      const filesToClean = [tempVideoPath, editedVideoPath, `/tmp/${media.id}_thumb.jpg`].filter(
        Boolean,
      ) as string[];

      for (const file of filesToClean) {
        try {
          if (fsSync.existsSync(file)) {
            fsSync.unlinkSync(file);
          }
        } catch {}
      }

      // Clean up editing temp directory if it exists
      if (editedVideoPath) {
        try {
          const editDir = path.dirname(editedVideoPath);
          if (editDir.includes('video-edit-')) {
            await fs.rm(editDir, { recursive: true, force: true });
          }
        } catch {}
      }
    }
  }

  /**
   * Check if video edits object has any actual edits
   */
  private hasVideoEdits(edits: VideoEditOptions): boolean {
    if (!edits || typeof edits !== 'object') return false;
    return !!(
      (edits.trimStart != null && edits.trimStart > 0) ||
      (edits.trimEnd != null && edits.trimEnd > 0) ||
      (edits.effect && edits.effect !== 'none') ||
      (edits.overlayText && edits.overlayText?.trim()) ||
      edits.muteOriginal ||
      edits.musicPath ||
      edits.musicUrl ||
      edits.addMusic ||
      (edits.brightness != null && edits.brightness !== 0) ||
      (edits.contrast != null && edits.contrast !== 1) ||
      (edits.saturation != null && edits.saturation !== 1) ||
      (edits.rotate != null && edits.rotate !== 0) ||
      (edits.flip && edits.flip !== 'none') ||
      (edits.speed != null && edits.speed !== 1) ||
      (edits.aspectRatio && edits.aspectRatio !== 'original') ||
      (edits.crop &&
        (edits.crop.width !== 100 ||
          edits.crop.height !== 100 ||
          edits.crop.x !== 0 ||
          edits.crop.y !== 0)) ||
      (edits.overlayElements && edits.overlayElements.length > 0)
    );
  }

  /**
   * Helper: Extract S3 key from URL
   */
  private extractS3Key(url: string): string {
    if (url.startsWith('s3://')) {
      return url.replace(`s3://${this.bucketName}/`, '');
    }
    // Extract from HTTP URL: http://host/bucket/key (key can have slashes, e.g. listings/xxx/id.mp4)
    const bucketPrefix = `/${this.bucketName}/`;
    const idx = url.indexOf(bucketPrefix);
    if (idx >= 0) {
      return url.substring(idx + bucketPrefix.length).replace(/^\//, '');
    }
    throw new Error(`Invalid S3 URL format: ${url}`);
  }

  /**
   * Helper: Download file from S3
   */
  private async downloadFromS3(key: string): Promise<Buffer> {
    const object = await this.s3
      .getObject({
        Bucket: this.bucketName,
        Key: key,
      })
      .promise();

    return object.Body as Buffer;
  }

  /**
   * Helper: Upload file to S3
   */
  private async uploadToS3(key: string, data: Buffer, contentType: string): Promise<void> {
    await this.s3
      .putObject({
        Bucket: this.bucketName,
        Key: key,
        Body: data,
        ContentType: contentType,
      })
      .promise();
  }
}
