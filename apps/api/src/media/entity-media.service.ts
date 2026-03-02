import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { FileValidationHelper } from './file-validation.helper';
import { MediaType } from '@apartments/shared';

import { getErrorMessage } from '../common/types/errors.types';
const ENTITY_LOGOS_PREFIX = 'entity-logos/';
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

@Injectable()
export class EntityMediaService {
  private s3: AWS.S3;
  private bucketName: string;
  private apiBaseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9010';
    const s3Endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;
    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });
    this.bucketName = process.env.S3_BUCKET || 'apartments-media';
    this.apiBaseUrl =
      process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002';
  }

  /**
   * Import image from URL, store in S3, return platform URL
   */
  async importFromUrl(url: string): Promise<{ url: string; mediaId: string }> {
    if (!url?.trim()) {
      throw new BadRequestException({ message: 'URL is required', messageAz: 'URL tələb olunur' });
    }

    const trimmedUrl = url.trim();
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      throw new BadRequestException({
        message: 'Invalid URL format',
        messageAz: 'URL formatı etibarsızdır',
      });
    }

    try {
      const response = await axios.get(trimmedUrl, {
        responseType: 'arraybuffer',
        timeout: 10000,
        maxContentLength: MAX_IMAGE_SIZE,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ApartmentsBot/1.0)' },
      });

      const buffer = Buffer.from(response.data);
      const contentType = (response.headers['content-type'] || 'image/jpeg').split(';')[0].trim();

      if (!ALLOWED_IMAGE_MIMES.includes(contentType)) {
        const ext = trimmedUrl.match(/\.(jpg|jpeg|png|webp|gif)/i)?.[0]?.toLowerCase();
        const mimeFromExt: Record<string, string> = {
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.png': 'image/png',
          '.webp': 'image/webp',
          '.gif': 'image/gif',
        };
        const fallbackMime = ext ? mimeFromExt[ext] : 'image/jpeg';
        if (!ALLOWED_IMAGE_MIMES.includes(fallbackMime)) {
          throw new BadRequestException({
            message: 'Invalid image type. Allowed: JPEG, PNG, WebP, GIF',
            messageAz: 'Etibarsız şəkil tipi. İcazə verilən: JPEG, PNG, WebP, GIF',
          });
        }
      }

      const detectedMime = FileValidationHelper.detectFileTypeFromMagicBytes(buffer) || contentType;
      if (!ALLOWED_IMAGE_MIMES.includes(detectedMime)) {
        throw new BadRequestException({
          message: 'File content is not a valid image',
          messageAz: 'Fayl məzmunu etibarsız şəkildir',
        });
      }

      const ext = FileValidationHelper.getFileExtension(detectedMime) || '.jpg';
      const mediaId = `${uuidv4()}${ext}`;
      const key = ENTITY_LOGOS_PREFIX + mediaId;

      await this.s3
        .putObject({
          Bucket: this.bucketName,
          Key: key,
          Body: buffer,
          ContentType: detectedMime,
        })
        .promise();

      const platformUrl = `${this.apiBaseUrl}/api/v1/media/entity/${mediaId}`;
      return { url: platformUrl, mediaId };
    } catch (error: unknown) {
      if (error instanceof BadRequestException) throw error;
      if ((error as { response?: { status?: number } })?.response?.status === 404) {
        throw new BadRequestException({
          message: 'Image not found at URL',
          messageAz: 'URL ünvanında şəkil tapılmadı',
        });
      }
      throw new BadRequestException({
        message: getErrorMessage(error) || 'Failed to fetch image from URL',
        messageAz: 'URL-dən şəkil alına bilmədi',
      });
    }
  }

  /**
   * Upload image file, store in S3, return platform URL
   */
  async uploadEntityImage(
    buffer: Buffer,
    mimeType: string,
    originalFilename?: string,
  ): Promise<{ url: string; mediaId: string }> {
    FileValidationHelper.validateMimeType(mimeType, MediaType.IMAGE);
    FileValidationHelper.validateFileSize(buffer.length, MediaType.IMAGE);
    FileValidationHelper.validateFileContent(buffer, mimeType);

    const ext = FileValidationHelper.getFileExtension(mimeType) || '.jpg';
    const mediaId = `${uuidv4()}${ext}`;
    const key = ENTITY_LOGOS_PREFIX + mediaId;

    await this.s3
      .putObject({
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
      .promise();

    const platformUrl = `${this.apiBaseUrl}/api/v1/media/entity/${mediaId}`;
    return { url: platformUrl, mediaId };
  }

  /**
   * Get entity logo stream from S3 (for GET /media/entity/:id)
   */
  async getEntityLogoStream(filename: string): Promise<{
    stream: Buffer;
    contentType: string;
    contentLength: number;
  }> {
    const key = ENTITY_LOGOS_PREFIX + filename;
    try {
      const object = await this.s3.getObject({ Bucket: this.bucketName, Key: key }).promise();

      if (!object.Body) {
        throw new NotFoundException('Entity image not found');
      }

      const ext = filename.match(/\.(jpg|jpeg|png|webp|gif)$/i)?.[0]?.toLowerCase();
      const contentTypeMap: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
      };
      const contentType = object.ContentType || contentTypeMap[ext || ''] || 'image/jpeg';

      return {
        stream: object.Body as Buffer,
        contentType,
        contentLength: object.ContentLength || (object.Body as Buffer).length,
      };
    } catch (error: unknown) {
      if (
        (error as { code?: string; statusCode?: number })?.code === 'NoSuchKey' ||
        (error as { statusCode?: number })?.statusCode === 404
      ) {
        throw new NotFoundException('Entity image not found');
      }
      throw error;
    }
  }
}
