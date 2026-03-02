import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';

/**
 * Text Moderation Service
 * Uses OpenAI Moderation API (100% FREE, unlimited)
 *
 * Detection Categories:
 * - Hate: Hate speech and discrimination
 * - Harassment: Threats, bullying
 * - Self-harm: Self-harm content
 * - Sexual: Sexual content
 * - Violence: Violent content
 */
@Injectable()
export class TextModerationService {
  private openai: OpenAI;
  private isConfigured: boolean;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      console.warn('⚠️ OPENAI_API_KEY not set - text moderation will be disabled');
      console.warn('📝 Get a free key at: https://platform.openai.com/api-keys');
      this.isConfigured = false;
      return;
    }

    try {
      this.openai = new OpenAI({ apiKey });
      this.isConfigured = true;
      console.log('✅ OpenAI text moderation configured');
    } catch (error) {
      console.error('❌ Failed to initialize OpenAI:', error);
      this.isConfigured = false;
    }
  }

  /**
   * Moderate text content
   * @param text - Text to analyze (title, description, etc.)
   * @returns Moderation result with approval status
   */
  async moderateText(text: string): Promise<{
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
    categories: {
      hate: boolean;
      harassment: boolean;
      selfHarm: boolean;
      sexual: boolean;
      violence: boolean;
    };
    scores: {
      hate: number;
      harassment: number;
      selfHarm: number;
      sexual: number;
      violence: number;
    };
    details?: string;
  }> {
    if (!this.isConfigured) {
      console.warn('⚠️ OpenAI not configured, allowing text by default');
      return {
        approved: true,
        severity: 'SAFE',
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        details: 'OpenAI not configured - failed open',
      };
    }

    if (!text || text.trim().length === 0) {
      return {
        approved: true,
        severity: 'SAFE',
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
      };
    }

    try {
      console.log(`🔍 Analyzing text (${text.length} chars)...`);

      const moderation = await this.openai.moderations.create({
        input: text,
      });

      const result = moderation.results[0];

      // Extract categories
      const categories = {
        hate: result.categories.hate || result.categories['hate/threatening'] || false,
        harassment: result.categories.harassment || result.categories['harassment/threatening'] || false,
        selfHarm: result.categories['self-harm'] || result.categories['self-harm/intent'] || result.categories['self-harm/instructions'] || false,
        sexual: result.categories.sexual || result.categories['sexual/minors'] || false,
        violence: result.categories.violence || result.categories['violence/graphic'] || false,
      };

      // Extract scores
      const scores = {
        hate: Math.max(
          result.category_scores.hate || 0,
          result.category_scores['hate/threatening'] || 0
        ),
        harassment: Math.max(
          result.category_scores.harassment || 0,
          result.category_scores['harassment/threatening'] || 0
        ),
        selfHarm: Math.max(
          result.category_scores['self-harm'] || 0,
          result.category_scores['self-harm/intent'] || 0,
          result.category_scores['self-harm/instructions'] || 0
        ),
        sexual: Math.max(
          result.category_scores.sexual || 0,
          result.category_scores['sexual/minors'] || 0
        ),
        violence: Math.max(
          result.category_scores.violence || 0,
          result.category_scores['violence/graphic'] || 0
        ),
      };

      console.log('📊 Moderation scores:', JSON.stringify(scores, null, 2));

      // Decision logic
      const decision = this.makeDecision(result.flagged, categories, scores);

      console.log(`${decision.approved ? '✅' : '❌'} Text ${decision.approved ? 'approved' : 'rejected'}: ${decision.reason || 'Safe content'}`);

      return {
        ...decision,
        categories,
        scores,
      };
    } catch (error) {
      console.error('❌ Text moderation error:', error);
      // Fail open - allow text if moderation fails
      return {
        approved: true,
        severity: 'SAFE',
        categories: {
          hate: false,
          harassment: false,
          selfHarm: false,
          sexual: false,
          violence: false,
        },
        scores: {
          hate: 0,
          harassment: 0,
          selfHarm: 0,
          sexual: 0,
          violence: 0,
        },
        details: `Moderation error: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Decision logic based on OpenAI moderation results
   */
  private makeDecision(
    flagged: boolean,
    categories: Record<string, unknown>,
    scores: Record<string, unknown>,
  ): {
    approved: boolean;
    reason?: string;
    severity: 'SAFE' | 'WARNING' | 'CRITICAL';
  } {
    if (!flagged) {
      return {
        approved: true,
        severity: 'SAFE',
      };
    }

    // CRITICAL violations - Auto-reject
    const criticalCategories: string[] = [];

    if (categories.hate) {
      criticalCategories.push('hate speech');
    }
    if (categories.sexual) {
      criticalCategories.push('sexual content');
    }
    if (categories.violence) {
      criticalCategories.push('violent content');
    }
    if (categories.selfHarm) {
      criticalCategories.push('self-harm content');
    }
    if (categories.harassment) {
      criticalCategories.push('harassment');
    }

    if (criticalCategories.length > 0) {
      return {
        approved: false,
        reason: `Content policy violation detected: ${criticalCategories.join(', ')}. Please provide appropriate property descriptions.`,
        severity: 'CRITICAL',
      };
    }

    // Borderline cases (flagged but no specific category)
    return {
      approved: false,
      reason: 'Content flagged for manual review.',
      severity: 'WARNING',
    };
  }

  /**
   * Check if service is configured
   */
  isReady(): boolean {
    return this.isConfigured;
  }
}
