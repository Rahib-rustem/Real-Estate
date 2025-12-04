import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import { Media, Listing } from '@apartments/database';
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

    // Ensure bucket exists
    this.ensureBucket();
  }

  private async ensureBucket(): Promise<void> {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
    } catch (error) {
      // Bucket doesn't exist, create it
      await this.s3
        .createBucket({
          Bucket: this.bucketName,
        })
        .promise();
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

