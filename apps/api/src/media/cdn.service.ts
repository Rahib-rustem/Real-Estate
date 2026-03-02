import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as AWS from 'aws-sdk';
import * as crypto from 'crypto';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * CDN Provider types
 */
export type CdnProvider = 'cloudfront' | 'cloudflare' | 'bunny' | 'none';

/**
 * CDN URL options
 */
export interface CdnUrlOptions {
  /** Signed URL expiration in seconds (default: 3600) */
  expiresIn?: number;
  /** Force download instead of streaming */
  download?: boolean;
  /** Custom cache control header */
  cacheControl?: string;
}

/**
 * Cache invalidation result
 */
export interface InvalidationResult {
  id: string;
  status: string;
  paths: string[];
}

/**
 * CDN Configuration
 */
interface CdnConfig {
  provider: CdnProvider;
  distributionId?: string;
  domainName?: string;
  keyPairId?: string;
  privateKey?: string;
  zoneId?: string;
  apiToken?: string;
}

/**
 * CDN Service
 *
 * Handles CDN integration for video delivery with edge caching:
 * - CloudFront signed URLs
 * - Cloudflare cache management
 * - Cache invalidation
 * - Edge caching rules
 */
@Injectable()
export class CdnService implements OnModuleInit {
  private readonly logger = new Logger(CdnService.name);
  private cloudfront: AWS.CloudFront | null = null;
  private config: CdnConfig;

  constructor() {
    this.config = {
      provider: (process.env.CDN_PROVIDER as CdnProvider) || 'none',
      distributionId: process.env.CLOUDFRONT_DISTRIBUTION_ID,
      domainName: process.env.CDN_DOMAIN,
      keyPairId: process.env.CLOUDFRONT_KEY_PAIR_ID,
      privateKey: process.env.CLOUDFRONT_PRIVATE_KEY,
      zoneId: process.env.CLOUDFLARE_ZONE_ID,
      apiToken: process.env.CLOUDFLARE_API_TOKEN,
    };
  }

  async onModuleInit() {
    if (this.config.provider === 'cloudfront') {
      this.initCloudFront();
    }
    this.logger.log(`CDN Service initialized with provider: ${this.config.provider}`);
  }

  /**
   * Initialize CloudFront client
   */
  private initCloudFront(): void {
    this.cloudfront = new AWS.CloudFront({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
    });
  }

  /**
   * Get CDN URL for a media file
   */
  getCdnUrl(s3Key: string, options: CdnUrlOptions = {}): string {
    const { expiresIn = 3600 } = options;

    switch (this.config.provider) {
      case 'cloudfront':
        return this.getCloudFrontUrl(s3Key, expiresIn);
      case 'cloudflare':
      case 'bunny':
        return this.getGenericCdnUrl(s3Key);
      default:
        return this.getDirectS3Url(s3Key);
    }
  }

  /**
   * Get signed CloudFront URL
   */
  private getCloudFrontUrl(s3Key: string, expiresIn: number): string {
    const domain = this.config.domainName;
    const baseUrl = `https://${domain}/${s3Key}`;

    // If no signing keys configured, return unsigned URL
    if (!this.config.keyPairId || !this.config.privateKey) {
      return baseUrl;
    }

    // Create signed URL
    const expireTime = Math.floor(Date.now() / 1000) + expiresIn;
    const policy = JSON.stringify({
      Statement: [
        {
          Resource: baseUrl,
          Condition: {
            DateLessThan: {
              'AWS:EpochTime': expireTime,
            },
          },
        },
      ],
    });

    const signature = this.signCloudFrontPolicy(policy);
    const encodedPolicy = Buffer.from(policy)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    return `${baseUrl}?Policy=${encodedPolicy}&Signature=${signature}&Key-Pair-Id=${this.config.keyPairId}`;
  }

  /**
   * Sign CloudFront policy
   */
  private signCloudFrontPolicy(policy: string): string {
    if (!this.config.privateKey) {
      throw new Error('CloudFront private key not configured');
    }

    const sign = crypto.createSign('RSA-SHA1');
    sign.update(policy);
    const signature = sign.sign(this.config.privateKey, 'base64');

    return signature.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  /**
   * Get generic CDN URL (Cloudflare, Bunny, etc.)
   */
  private getGenericCdnUrl(s3Key: string): string {
    const domain = this.config.domainName;
    return `https://${domain}/${s3Key}`;
  }

  /**
   * Get direct S3 URL (no CDN)
   */
  private getDirectS3Url(s3Key: string): string {
    const s3Endpoint = process.env.S3_PUBLIC_URL || process.env.S3_ENDPOINT;
    const bucket = process.env.S3_BUCKET || 'apartments-media';
    return `${s3Endpoint}/${bucket}/${s3Key}`;
  }

  /**
   * Get HLS streaming URL with appropriate headers
   */
  getHlsStreamUrl(
    s3Key: string,
    options: CdnUrlOptions = {},
  ): { masterUrl: string; headers: Record<string, string> } {
    const baseUrl = this.getCdnUrl(s3Key, options);

    // HLS-specific headers for optimal streaming
    const headers: Record<string, string> = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Range',
      'Accept-Ranges': 'bytes',
    };

    return {
      masterUrl: baseUrl,
      headers,
    };
  }

  /**
   * Invalidate CDN cache for specific paths
   */
  async invalidateCache(paths: string[]): Promise<InvalidationResult | null> {
    if (this.config.provider === 'cloudfront') {
      return this.invalidateCloudFrontCache(paths);
    } else if (this.config.provider === 'cloudflare') {
      return this.invalidateCloudflareCache(paths);
    }

    this.logger.debug('No CDN configured, skipping cache invalidation');
    return null;
  }

  /**
   * Invalidate CloudFront cache
   */
  private async invalidateCloudFrontCache(paths: string[]): Promise<InvalidationResult> {
    if (!this.cloudfront || !this.config.distributionId) {
      throw new Error('CloudFront not configured');
    }

    const formattedPaths = paths.map((p) => (p.startsWith('/') ? p : `/${p}`));

    const result = await this.cloudfront
      .createInvalidation({
        DistributionId: this.config.distributionId,
        InvalidationBatch: {
          CallerReference: `invalidation-${Date.now()}`,
          Paths: {
            Quantity: formattedPaths.length,
            Items: formattedPaths,
          },
        },
      })
      .promise();

    this.logger.log(`CloudFront invalidation created: ${result.Invalidation?.Id}`);

    return {
      id: result.Invalidation?.Id || '',
      status: result.Invalidation?.Status || 'Unknown',
      paths: formattedPaths,
    };
  }

  /**
   * Invalidate Cloudflare cache
   */
  private async invalidateCloudflareCache(paths: string[]): Promise<InvalidationResult> {
    if (!this.config.zoneId || !this.config.apiToken) {
      throw new Error('Cloudflare not configured');
    }

    const domain = this.config.domainName;
    const urls = paths.map((p) => `https://${domain}/${p.replace(/^\//, '')}`);

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${this.config.zoneId}/purge_cache`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ files: urls }),
      },
    );

    const data = await response.json();

    if (!data.success) {
      throw new Error(`Cloudflare purge failed: ${JSON.stringify(data.errors)}`);
    }

    this.logger.log(`Cloudflare cache purged for ${urls.length} URLs`);

    return {
      id: data.result?.id || `cf-${Date.now()}`,
      status: 'Completed',
      paths,
    };
  }

  /**
   * Invalidate cache for a media item
   */
  async invalidateMediaCache(mediaId: string, patterns: string[] = []): Promise<void> {
    const defaultPatterns = [
      `media/${mediaId}*`,
      `listings/*/media/${mediaId}*`,
      `hls/${mediaId}/*`,
    ];

    const allPatterns = [...defaultPatterns, ...patterns];

    try {
      await this.invalidateCache(allPatterns);
    } catch (error: unknown) {
      this.logger.warn(`Failed to invalidate cache for ${mediaId}: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Get cache configuration for different content types
   */
  getCacheConfig(contentType: string): {
    maxAge: number;
    sMaxAge: number;
    staleWhileRevalidate: number;
  } {
    // HLS segments - short cache, quick refresh
    if (contentType.includes('.ts') || contentType.includes('mpegts')) {
      return {
        maxAge: 10,
        sMaxAge: 60,
        staleWhileRevalidate: 30,
      };
    }

    // HLS playlists - very short cache
    if (contentType.includes('.m3u8') || contentType.includes('mpegurl')) {
      return {
        maxAge: 2,
        sMaxAge: 10,
        staleWhileRevalidate: 5,
      };
    }

    // Video files - long cache
    if (contentType.includes('video')) {
      return {
        maxAge: 86400, // 1 day
        sMaxAge: 604800, // 7 days
        staleWhileRevalidate: 86400,
      };
    }

    // Thumbnails/images - very long cache
    if (contentType.includes('image')) {
      return {
        maxAge: 2592000, // 30 days
        sMaxAge: 31536000, // 1 year
        staleWhileRevalidate: 2592000,
      };
    }

    // Default
    return {
      maxAge: 3600,
      sMaxAge: 86400,
      staleWhileRevalidate: 3600,
    };
  }

  /**
   * Build Cache-Control header
   */
  buildCacheControlHeader(config: {
    maxAge: number;
    sMaxAge: number;
    staleWhileRevalidate: number;
  }): string {
    return `public, max-age=${config.maxAge}, s-maxage=${config.sMaxAge}, stale-while-revalidate=${config.staleWhileRevalidate}`;
  }

  /**
   * Check if CDN is configured and available
   */
  isAvailable(): boolean {
    return this.config.provider !== 'none' && !!this.config.domainName;
  }

  /**
   * Get current CDN provider
   */
  getProvider(): CdnProvider {
    return this.config.provider;
  }
}
