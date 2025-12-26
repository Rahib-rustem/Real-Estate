// Polyfill for deprecated util.isNullOrUndefined (required by nsfwjs)
import * as util from 'util';
if (!(util as any).isNullOrUndefined) {
  (util as any).isNullOrUndefined = function (val: any): boolean {
    return val === null || val === undefined;
  };
}

import { Injectable, Logger } from '@nestjs/common';
import * as nsfwjs from 'nsfwjs';
import * as tf from '@tensorflow/tfjs-node';
import * as https from 'https';
import * as http from 'http';

export interface NSFWPrediction {
  className: string;
  probability: number;
}

export interface NSFWCheckResult {
  isSafe: boolean;
  predictions: NSFWPrediction[];
  detectedCategories: string[];
  maxUnsafeProbability: number;
}

@Injectable()
export class NSFWDetectionService {
  private readonly logger = new Logger(NSFWDetectionService.name);
  private model: nsfwjs.NSFWJS | null = null;
  private modelLoading: Promise<void> | null = null;

  // Categories considered unsafe
  private readonly UNSAFE_CATEGORIES = ['Porn', 'Hentai', 'Sexy'];

  // Thresholds for different categories
  private readonly THRESHOLDS = {
    Porn: 0.6,    // 60% confidence for porn
    Hentai: 0.7,  // 70% confidence for hentai
    Sexy: 0.8,    // 80% confidence for sexy (to avoid false positives)
  };

  /**
   * Initialize the NSFW detection model
   * Called automatically when the module starts
   */
  async onModuleInit() {
    this.logger.log('Starting NSFW detection model initialization...');
    this.modelLoading = this.loadModel();
    await this.modelLoading;
  }

  /**
   * Load the NSFW.js model
   */
  private async loadModel(): Promise<void> {
    try {
      this.model = await nsfwjs.load();
      this.logger.log('✅ NSFW detection model loaded successfully');
    } catch (error: any) {
      this.logger.error('❌ Failed to load NSFW detection model:');
      this.logger.error(error.message || 'Unknown error');
      this.logger.warn('⚠️ NSFW detection will be disabled. Images will not be checked for inappropriate content.');
      this.model = null;
      // Don't throw - allow service to continue without NSFW detection
    }
  }

  /**
   * Check if an image contains NSFW content
   * @param imageUrl - URL of the image to check
   * @returns NSFWCheckResult with safety status and predictions
   */
  async checkImage(imageUrl: string): Promise<NSFWCheckResult> {
    try {
      // Wait for model to load if still loading
      if (this.modelLoading) {
        await this.modelLoading;
      }

      if (!this.model) {
        this.logger.error('NSFW model not loaded, failing safe');
        return {
          isSafe: true, // Fail safe - don't block if model isn't loaded
          predictions: [],
          detectedCategories: [],
          maxUnsafeProbability: 0,
        };
      }

      // Download and decode image
      const imageBuffer = await this.downloadImage(imageUrl);
      const image = await tf.node.decodeImage(imageBuffer, 3);

      // Run NSFW detection
      const predictions = await this.model.classify(image);

      // Clean up tensor to prevent memory leak
      image.dispose();

      // Analyze predictions
      const result = this.analyzePredictions(predictions);

      this.logger.log(
        `NSFW check for ${imageUrl.substring(0, 50)}... - Safe: ${result.isSafe}`,
      );

      if (!result.isSafe) {
        this.logger.warn(
          `⚠️ UNSAFE IMAGE DETECTED: ${result.detectedCategories.join(', ')}`,
        );
      }

      return result;
    } catch (error) {
      this.logger.error('Error in NSFW detection:', error);

      // Fail safe - if detection fails, allow the image but log the error
      return {
        isSafe: true,
        predictions: [],
        detectedCategories: [],
        maxUnsafeProbability: 0,
      };
    }
  }

  /**
   * Analyze NSFW predictions and determine if image is safe
   */
  private analyzePredictions(
    predictions: nsfwjs.PredictionType[],
  ): NSFWCheckResult {
    const detectedCategories: string[] = [];
    let maxUnsafeProbability = 0;

    // Check each unsafe category against its threshold
    for (const category of this.UNSAFE_CATEGORIES) {
      const prediction = predictions.find((p) => p.className === category);

      if (prediction) {
        const threshold = this.THRESHOLDS[category] || 0.6;

        if (prediction.probability > threshold) {
          detectedCategories.push(
            `${category} (${(prediction.probability * 100).toFixed(1)}%)`,
          );
          maxUnsafeProbability = Math.max(
            maxUnsafeProbability,
            prediction.probability,
          );
        }
      }
    }

    return {
      isSafe: detectedCategories.length === 0,
      predictions: predictions.map((p) => ({
        className: p.className,
        probability: p.probability,
      })),
      detectedCategories,
      maxUnsafeProbability,
    };
  }

  /**
   * Download image from URL
   */
  private downloadImage(url: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https') ? https : http;

      protocol
        .get(url, (response) => {
          // Handle redirects
          if (response.statusCode === 301 || response.statusCode === 302) {
            const redirectUrl = response.headers.location;
            if (redirectUrl) {
              this.downloadImage(redirectUrl).then(resolve).catch(reject);
              return;
            }
          }

          if (response.statusCode !== 200) {
            reject(new Error(`Failed to download image: ${response.statusCode}`));
            return;
          }

          const chunks: Buffer[] = [];

          response.on('data', (chunk) => chunks.push(chunk));
          response.on('end', () => resolve(Buffer.concat(chunks)));
          response.on('error', reject);
        })
        .on('error', reject);
    });
  }

  /**
   * Check multiple images at once
   * @param imageUrls - Array of image URLs to check
   * @returns Array of NSFW check results
   */
  async checkMultipleImages(
    imageUrls: string[],
  ): Promise<NSFWCheckResult[]> {
    const results = await Promise.all(
      imageUrls.map((url) => this.checkImage(url)),
    );
    return results;
  }

  /**
   * Check if any image in the array is unsafe
   * @param imageUrls - Array of image URLs to check
   * @returns true if all images are safe, false if any is unsafe
   */
  async areAllImagesSafe(imageUrls: string[]): Promise<{
    allSafe: boolean;
    unsafeImages: string[];
    results: NSFWCheckResult[];
  }> {
    const results = await this.checkMultipleImages(imageUrls);

    const unsafeImages = imageUrls.filter(
      (url, index) => !results[index].isSafe,
    );

    return {
      allSafe: unsafeImages.length === 0,
      unsafeImages,
      results,
    };
  }
}
