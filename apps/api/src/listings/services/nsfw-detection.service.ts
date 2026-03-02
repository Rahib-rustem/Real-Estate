import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

// Polyfill fetch for better Node.js compatibility
import fetch from 'cross-fetch';
if (!global.fetch) {
  (globalThis as typeof globalThis & { fetch?: typeof fetch }).fetch = fetch;
}

import * as tf from '@tensorflow/tfjs-node';
import * as nsfwjs from 'nsfwjs';
import axios from 'axios';
import sharp from 'sharp';
import * as path from 'path';
import * as fs from 'fs';
import { downloadNSFWModel } from './model-downloader';

export interface NSFWPrediction {
  className: string;
  probability: number;
}

export interface NSFWCheckResult {
  isSafe: boolean;
  predictions: NSFWPrediction[];
  detectedCategories: string[];
  maxUnsafeProbability: number;
  // Extended fields for new API
  approved?: boolean;
  reason?: string;
  severity?: 'SAFE' | 'WARNING' | 'CRITICAL';
  scores?: {
    Drawing: number;
    Hentai: number;
    Neutral: number;
    Porn: number;
    Sexy: number;
  };
  details?: string;
}

/**
 * NSFW Detection Service
 * Uses NSFW.js (TensorFlow) to detect inappropriate images
 * 100% FREE - No API calls, runs locally
 *
 * Detection Classes:
 * - Drawing: Safe artwork
 * - Hentai: Anime porn
 * - Neutral: Normal content
 * - Porn: Explicit content
 * - Sexy: Suggestive content
 */
@Injectable()
export class NSFWDetectionService implements OnModuleInit {
  private readonly logger = new Logger(NSFWDetectionService.name);
  private model: Awaited<ReturnType<typeof import('nsfwjs').load>> | null = null;
  private isModelLoaded = false;

  async onModuleInit() {
    try {
      this.logger.log('🔄 Loading NSFW detection model...');

      // Define local model directory
      const modelDir = path.join(__dirname, '../../../../public/nsfw-model');

      // Check if model already exists locally
      const modelJsonPath = path.join(modelDir, 'model.json');
      const modelExists = fs.existsSync(modelJsonPath);

      if (!modelExists) {
        this.logger.log('Model not found locally, downloading...');
        const downloaded = await downloadNSFWModel(modelDir);

        if (!downloaded) {
          throw new Error('Failed to download model from all sources');
        }

        this.logger.log('✅ Model downloaded successfully');
      } else {
        this.logger.log('Using cached local model');
      }

      // Load model from local directory using file:// protocol
      const modelUrl = `file://${modelJsonPath}`;
      this.logger.log(`Loading model from: ${modelUrl}`);
      this.model = await nsfwjs.load(modelUrl);
      this.isModelLoaded = true;
      this.logger.log('✅ NSFW detection model loaded successfully');
    } catch (error) {
      this.logger.error('❌ Failed to load NSFW model:', error instanceof Error ? error.message : String(error));
      this.logger.warn('⚠️ NSFW detection will be disabled - images will not be checked');
      this.isModelLoaded = false;
    }
  }

  /**
   * Check if an image contains NSFW content (Legacy API for backward compatibility)
   * @param imageUrl - URL of the image to check
   * @returns NSFWCheckResult with safety status and predictions
   */
  async checkImage(imageUrl: string): Promise<NSFWCheckResult> {
    const result = await this.checkImageDetailed(imageUrl);

    return {
      isSafe: result.approved,
      predictions: result.scores ? Object.entries(result.scores).map(([className, probability]) => ({
        className,
        probability,
      })) : [],
      detectedCategories: result.approved ? [] : [result.reason || 'unknown'],
      maxUnsafeProbability: result.scores ? Math.max(
        result.scores.Porn,
        result.scores.Hentai,
        result.scores.Sexy
      ) : 0,
      // Include new fields
      ...result,
    };
  }

  /**
   * Check if an image contains NSFW content (New detailed API)
   * @param imageUrl - URL or local path to image
   * @returns Moderation result with approval status
   */
  async checkImageDetailed(imageUrl: string): Promise<{
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
    scores: {
      Drawing: number;
      Hentai: number;
      Neutral: number;
      Porn: number;
      Sexy: number;
    };
    details?: string;
  }> {
    if (!this.isModelLoaded) {
      this.logger.warn('⚠️ NSFW model not loaded, allowing image by default');
      return {
        approved: true,
        severity: 'SAFE',
        scores: { Drawing: 0, Hentai: 0, Neutral: 1, Porn: 0, Sexy: 0 },
        details: 'Model not loaded - failed open',
      };
    }

    try {
      this.logger.debug(`🔍 Analyzing image: ${imageUrl}`);

      // Download and process image
      const imageBuffer = await this.downloadImage(imageUrl);
      const processedBuffer = await this.preprocessImage(imageBuffer);

      // Convert to tensor
      const image = tf.node.decodeImage(processedBuffer, 3);

      // Run prediction
      const predictions = await this.model.classify(image as import('@tensorflow/tfjs').Tensor3D);
      image.dispose(); // Clean up tensor

      // Convert predictions to scores object
      const scores = {
        Drawing: 0,
        Hentai: 0,
        Neutral: 0,
        Porn: 0,
        Sexy: 0,
      };

      predictions.forEach((pred: { className: string; probability: number }) => {
        scores[pred.className as keyof typeof scores] = pred.probability;
      });

      this.logger.debug('📊 NSFW Scores:', JSON.stringify(scores, null, 2));

      // Decision logic
      const result = this.makeDecision(scores);

      this.logger.log(`${result.approved ? '✅' : '❌'} Image ${result.approved ? 'approved' : 'rejected'}: ${result.reason || 'Safe content'}`);

      return result;
    } catch (error) {
      this.logger.error('❌ NSFW detection error:', error);
      // Fail open - allow image if detection fails (don't block legitimate content)
      return {
        approved: true,
        severity: 'SAFE',
        scores: { Drawing: 0, Hentai: 0, Neutral: 0, Porn: 0, Sexy: 0 },
        details: `Detection error: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Check multiple images in parallel
   */
  async checkImages(imageUrls: string[]): Promise<{
    approved: boolean;
    rejectedImage?: string;
    reason?: string;
    results: Array<{ approved: boolean; reason?: string; severity: 'SAFE' | 'WARNING' | 'CRITICAL'; scores: { Drawing: number; Hentai: number; Neutral: number; Porn: number; Sexy: number }; details?: string }>;
  }> {
    this.logger.log(`🔍 Analyzing ${imageUrls.length} images...`);

    const results = await Promise.all(
      imageUrls.map(url => this.checkImageDetailed(url))
    );

    // Find first rejected image
    const rejectedIndex = results.findIndex(r => !r.approved);

    if (rejectedIndex !== -1) {
      return {
        approved: false,
        rejectedImage: imageUrls[rejectedIndex],
        reason: results[rejectedIndex].reason,
        results,
      };
    }

    return {
      approved: true,
      results,
    };
  }

  /**
   * Check multiple images at once (Legacy API)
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
   * Check if any image in the array is unsafe (Legacy API)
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

  /**
   * Decision logic based on NSFW scores
   */
  private makeDecision(scores: {
    Drawing: number;
    Hentai: number;
    Neutral: number;
    Porn: number;
    Sexy: number;
  }): {
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
    scores: { Drawing: number; Hentai: number; Neutral: number; Porn: number; Sexy: number };
  } {
    // CRITICAL: Explicit content - Auto-reject
    if (scores.Porn > 0.6) {
      return {
        approved: false,
        reason: 'Explicit content detected (pornography). Please upload property photos only.',
        severity: 'CRITICAL',
        scores,
      };
    }

    if (scores.Hentai > 0.7) {
      return {
        approved: false,
        reason: 'Inappropriate content detected. Please upload property photos only.',
        severity: 'CRITICAL',
        scores,
      };
    }

    // WARNING: Suggestive content - Auto-reject
    if (scores.Sexy > 0.8) {
      return {
        approved: false,
        reason: 'Suggestive content detected. Please upload appropriate property photos.',
        severity: 'WARNING',
        scores,
      };
    }

    // Borderline cases - Allow but log for review
    if (scores.Sexy > 0.6 || scores.Porn > 0.3) {
      this.logger.warn('⚠️ Borderline NSFW content detected - allowing but flagging');
      return {
        approved: true,
        reason: 'Borderline content detected - flagged for review',
        severity: 'WARNING',
        scores,
      };
    }

    // Safe content
    return {
      approved: true,
      severity: 'SAFE',
      scores,
    };
  }

  /**
   * Download image from URL
   */
  private async downloadImage(imageUrl: string): Promise<Buffer> {
    try {
      // Check if it's a local file path
      if (imageUrl.startsWith('/') || imageUrl.startsWith('file://')) {
        const fs = require('fs').promises;
        return await fs.readFile(imageUrl.replace('file://', ''));
      }

      // Download from URL
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 10000, // 10 second timeout
        maxContentLength: 50 * 1024 * 1024, // 50MB max
      });

      return Buffer.from(response.data);
    } catch (error) {
      throw new Error(`Failed to download image: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Preprocess image for NSFW.js model
   * Resize to reasonable dimensions to speed up processing
   */
  private async preprocessImage(buffer: Buffer): Promise<Buffer> {
    try {
      return await sharp(buffer)
        .resize(224, 224, { fit: 'cover' }) // NSFW.js works well with 224x224
        .jpeg({ quality: 90 })
        .toBuffer();
    } catch (error) {
      this.logger.warn('⚠️ Image preprocessing failed, using original:', error instanceof Error ? error.message : String(error));
      return buffer;
    }
  }

  /**
   * Get model status
   */
  isReady(): boolean {
    return this.isModelLoaded;
  }
}
