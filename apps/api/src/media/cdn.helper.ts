import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

/**
 * CDN Helper - Generates CDN URLs for media files
 * 
 * Supports:
 * - CloudFront (AWS)
 * - Cloudflare
 * - Custom CDN URLs
 * - Fallback to S3/MinIO direct URLs
 * 
 * Configuration:
 * - CDN_ENABLED: Enable CDN (default: false)
 * - CDN_BASE_URL: Base CDN URL (e.g., https://d1234567890.cloudfront.net)
 * - CDN_PATH_PREFIX: Optional path prefix (e.g., /media)
 * - S3_PUBLIC_URL: Fallback S3/MinIO public URL
 */
export class CdnHelper {
  private readonly logger = new Logger(CdnHelper.name);
  private readonly cdnEnabled: boolean;
  private readonly cdnBaseUrl: string | null;
  private readonly cdnPathPrefix: string;
  private readonly s3PublicUrl: string;
  private readonly bucketName: string;

  constructor(
    private readonly configService: ConfigService,
  ) {
    this.cdnEnabled = this.configService.get<string>('CDN_ENABLED', 'false') === 'true';
    this.cdnBaseUrl = this.configService.get<string>('CDN_BASE_URL') || null;
    this.cdnPathPrefix = this.configService.get<string>('CDN_PATH_PREFIX', '').replace(/^\/+|\/+$/g, ''); // Remove leading/trailing slashes
    this.s3PublicUrl = this.configService.get<string>('S3_PUBLIC_URL') || 
                      this.configService.get<string>('S3_ENDPOINT') || 
                      this.configService.get<string>('MINIO_PUBLIC_URL') ||
                      `${this.configService.get<string>('MINIO_HOST', 'localhost')}:${this.configService.get<string>('MINIO_PORT', '9010')}`;
    this.bucketName = this.configService.get<string>('S3_BUCKET') || 'apartments-media';

    if (this.cdnEnabled && !this.cdnBaseUrl) {
      this.logger.warn('⚠️  CDN_ENABLED is true but CDN_BASE_URL is not set. CDN will be disabled.');
    }
  }

  /**
   * Generate CDN URL for a media file
   * @param key S3 key (path to file in bucket)
   * @returns CDN URL if enabled, otherwise S3/MinIO direct URL
   */
  getCdnUrl(key: string): string {
    // Remove leading slash if present
    const cleanKey = key.replace(/^\/+/, '');

    if (this.cdnEnabled && this.cdnBaseUrl) {
      // Build CDN URL
      const cdnUrl = this.buildCdnUrl(cleanKey);
      this.logger.debug(`Generated CDN URL: ${cdnUrl} for key: ${cleanKey}`);
      return cdnUrl;
    }

    // Fallback to S3/MinIO direct URL
    const s3Url = this.buildS3Url(cleanKey);
    this.logger.debug(`Using S3 direct URL: ${s3Url} for key: ${cleanKey}`);
    return s3Url;
  }

  /**
   * Build CDN URL with optional path prefix
   */
  private buildCdnUrl(key: string): string {
    const baseUrl = this.cdnBaseUrl!.replace(/\/+$/, ''); // Remove trailing slashes
    const prefix = this.cdnPathPrefix ? `/${this.cdnPathPrefix}` : '';
    return `${baseUrl}${prefix}/${key}`;
  }

  /**
   * Build S3/MinIO direct URL
   */
  private buildS3Url(key: string): string {
    const baseUrl = this.s3PublicUrl.replace(/\/+$/, ''); // Remove trailing slashes
    return `${baseUrl}/${this.bucketName}/${key}`;
  }

  /**
   * Check if CDN is enabled and configured
   */
  isCdnEnabled(): boolean {
    return this.cdnEnabled && !!this.cdnBaseUrl;
  }

  /**
   * Get CDN base URL (for logging/monitoring)
   */
  getCdnBaseUrl(): string | null {
    return this.cdnBaseUrl;
  }
}
