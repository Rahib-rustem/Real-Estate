import { Injectable, Logger } from '@nestjs/common';
// NSFW detection is disabled due to compatibility issues with Node.js
// import * as nsfwjs from 'nsfwjs';
// import * as tf from '@tensorflow/tfjs-node';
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

  /**
   * Initialize the NSFW detection model
   * Called automatically when the module starts
   */
  async onModuleInit() {
    this.logger.warn('⚠️ NSFW detection is disabled due to compatibility issues with Node.js');
    this.logger.warn('⚠️ Images will not be checked for inappropriate content');
  }

  /**
   * Check if an image contains NSFW content
   * @param imageUrl - URL of the image to check
   * @returns NSFWCheckResult with safety status and predictions
   */
  async checkImage(imageUrl: string): Promise<NSFWCheckResult> {
    // NSFW detection is disabled - always return safe
    return {
      isSafe: true,
      predictions: [],
      detectedCategories: [],
      maxUnsafeProbability: 0,
    };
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
