import { Injectable, Logger, OnModuleInit } from '@nestjs/common';


import { getErrorMessage } from '../../common/types/errors.types';
export interface ProfanityCheckResult {
  isProfane: boolean;
  cleanedText: string;
  detectedWords: string[];
}

@Injectable()
export class ProfanityDetectionService implements OnModuleInit {
  private readonly logger = new Logger(ProfanityDetectionService.name);
  private filter: { addWords: (...words: string[]) => void; isProfane: (text: string) => boolean; clean: (text: string) => string; removeWords?: (...words: string[]) => void };
  private filterReady: Promise<void>;

  constructor() {
    // Initialize with dummy filter first, then try to load real one asynchronously
    this.filter = {
      addWords: () => {},
      isProfane: () => false,
      clean: (text: string) => text,
    };
    this.filterReady = this.initializeFilter();
  }

  async onModuleInit() {
    // Don't block startup - initialize in background
    this.filterReady.catch((error) => {
      this.logger.warn('Profanity filter initialization failed, using dummy filter:', getErrorMessage(error));
    });
  }

  private async initializeFilter() {
    try {
      // bad-words is an ES module that has compatibility issues with NestJS/TypeScript
      // Try multiple import strategies to handle different module systems
      let Filter: unknown;
      
      try {
        // Strategy 1: Try dynamic import (works in ESM environments)
        const badWordsModule = await import('bad-words');
        Filter = badWordsModule.default || badWordsModule.Filter || badWordsModule;
        
        // If it's a namespace, try to get the default export
        if (typeof Filter === 'object' && Filter !== null && !(Filter as { prototype?: unknown }).prototype) {
          Filter = (Filter as { default?: unknown; Filter?: unknown }).default || (Filter as { Filter?: unknown }).Filter || Filter;
        }
      } catch (importError: unknown) {
        // Strategy 2: Try using createRequire (works in Node.js with ESM support)
        try {
          const { createRequire } = await import('module');
          // Use __dirname or process.cwd() as fallback (avoid import.meta.url for compatibility)
          const requirePath = typeof __dirname !== 'undefined' ? __dirname : process.cwd();
          const require = createRequire(requirePath + '/package.json');
          Filter = require('bad-words');
          if ((Filter as { default?: unknown }).default) {
            Filter = (Filter as { default: unknown }).default;
          }
        } catch (requireError: unknown) {
          // Strategy 3: Try direct require (works in CommonJS)
          try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            Filter = require('bad-words');
            if ((Filter as { default?: unknown }).default) {
              Filter = (Filter as { default: unknown }).default;
            }
          } catch (directRequireError: unknown) {
            // All methods failed - throw descriptive error
            throw new Error(
              `All import methods failed. ` +
              `Import: ${getErrorMessage(importError)}. ` +
              `CreateRequire: ${getErrorMessage(requireError)}. ` +
              `DirectRequire: ${getErrorMessage(directRequireError)}`
            );
          }
        }
      }

      // Initialize the filter - handle both class and instance
      if (typeof Filter === 'function') {
        this.filter = new (Filter as new () => { addWords: (w: string | string[]) => void; isProfane: (t: string) => boolean; clean: (t: string) => string })();
      } else if (Filter && typeof (Filter as { isProfane?: (t: string) => boolean }).isProfane === 'function') {
        // Already an instance
        this.filter = Filter as { addWords: (w: string | string[]) => void; isProfane: (t: string) => boolean; clean: (t: string) => string };
      } else {
        throw new Error('Filter is not a valid class or instance');
      }

      // Add Azerbaijani profanity and inappropriate words
      this.addAzerbaijaniWords();

      // Add Russian profanity
      this.addRussianWords();

      // Add sexual/escort service related keywords
      this.addSexualKeywords();

      // Add scam-related keywords
      this.addScamKeywords();

      this.logger.log('✅ Profanity detection service initialized');
    } catch (error: unknown) {
      // Log as warning instead of error to avoid alarming logs
      // The service will continue to work with a dummy filter
      this.logger.warn(`⚠️ Profanity filter initialization failed (using dummy filter): ${getErrorMessage(error)}`);
      // Create a dummy filter that does nothing
      this.filter = {
        addWords: () => {},
        isProfane: () => false,
        clean: (text: string) => text,
      };
    }
  }

  /**
   * Add Azerbaijani profanity words
   */
  private addAzerbaijaniWords() {
    const azerbaijaniProfanity = [
      // Common Azerbaijani profanity
      'göt',
      'sik',
      'amcıq',
      'orospu',
      'peysər',
      'peyser',
      'lotu',
      'qəhbə',
      'qahba',
      'fahişə',
      'fahise',
      'sürtük',
      'surtuk',

      // Variations and typos
      'g0t',
      's1k',
      'orosp',
      'qehbe',
    ];

    this.filter.addWords(...azerbaijaniProfanity);
  }

  /**
   * Add Russian profanity words
   */
  private addRussianWords() {
    const russianProfanity = [
      // Common Russian profanity (basic list)
      'блять',
      'блядь',
      'сука',
      'хуй',
      'пизда',
      'ебать',
      'ебал',
      'чмо',
      'мудак',
      'дерьмо',
      'говно',

      // Transliterations
      'blyat',
      'blyad',
      'suka',
      'hui',
      'pizda',
      'ebat',
    ];

    this.filter.addWords(...russianProfanity);
  }

  /**
   * Add sexual and escort service keywords
   */
  private addSexualKeywords() {
    const sexualKeywords = [
      // English
      'escort',
      'prostitute',
      'sex service',
      'massage service',
      'call girl',
      'hooker',
      'adult service',
      'intimate service',

      // Azerbaijani
      'seks xidməti',
      'seks xidmeti',
      'intim xidmət',
      'intim xidmet',
      'massaj xidməti',

      // Russian
      'секс услуги',
      'интим услуги',
      'эскорт',
      'проститутка',
      'девушка по вызову',
    ];

    this.filter.addWords(...sexualKeywords);
  }

  /**
   * Add scam and fraud keywords
   */
  private addScamKeywords() {
    const scamKeywords = [
      // Explicit scam indicators
      'money laundering',
      'fake documents',
      'fake passport',
      'black money',
      'crypto scam',

      // Azerbaijani
      'pul yuyma',
      'saxta sənəd',
      'saxta senед',
      'qara pul',

      // Russian
      'отмывание денег',
      'фальшивые документы',
      'черные деньги',
    ];

    this.filter.addWords(...scamKeywords);
  }

  /**
   * Check if text contains profanity
   * @param text - Text to check
   * @returns boolean - true if profane
   */
  async containsProfanity(text: string): Promise<boolean> {
    if (!text) return false;
    await this.filterReady;
    return this.filter.isProfane(text);
  }

  /**
   * Get cleaned version of text with profanity replaced by asterisks
   * @param text - Text to clean
   * @returns string - Cleaned text
   */
  async cleanText(text: string): Promise<string> {
    if (!text) return text;
    await this.filterReady;
    return this.filter.clean(text);
  }

  /**
   * Comprehensive profanity check with detailed results
   * @param text - Text to check
   * @returns ProfanityCheckResult with details
   */
  async checkText(text: string): Promise<ProfanityCheckResult> {
    if (!text) {
      return {
        isProfane: false,
        cleanedText: text,
        detectedWords: [],
      };
    }

    await this.filterReady;
    const isProfane = this.filter.isProfane(text);
    const cleanedText = this.filter.clean(text);

    // Try to detect which words were flagged by comparing original and cleaned
    const detectedWords = this.extractDetectedWords(text, cleanedText);

    if (isProfane) {
      this.logger.warn(`⚠️ Profanity detected: ${detectedWords.join(', ')}`);
    }

    return {
      isProfane,
      cleanedText,
      detectedWords,
    };
  }

  /**
   * Extract detected profane words by comparing original and cleaned text
   */
  private extractDetectedWords(
    original: string,
    cleaned: string,
  ): string[] {
    const detected: string[] = [];

    // Simple heuristic: find words that were replaced with asterisks
    const originalWords = original.toLowerCase().split(/\s+/);
    const cleanedWords = cleaned.toLowerCase().split(/\s+/);

    for (let i = 0; i < originalWords.length && i < cleanedWords.length; i++) {
      if (originalWords[i] !== cleanedWords[i] && cleanedWords[i].includes('*')) {
        detected.push(originalWords[i]);
      }
    }

    return detected;
  }

  /**
   * Check multiple texts at once
   * @param texts - Array of texts to check
   * @returns Array of results
   */
  async checkMultipleTexts(texts: string[]): Promise<ProfanityCheckResult[]> {
    return Promise.all(texts.map((text) => this.checkText(text)));
  }

  /**
   * Check if any of the provided texts contains profanity
   * @param texts - Array of texts to check
   * @returns true if any text is profane
   */
  async anyContainsProfanity(texts: string[]): Promise<boolean> {
    const results = await Promise.all(texts.map((text) => this.containsProfanity(text)));
    return results.some((result) => result);
  }

  /**
   * Add custom words to the filter
   * @param words - Array of words to add
   */
  addCustomWords(words: string[]) {
    this.filter.addWords(...words);
    this.logger.log(`Added ${words.length} custom words to profanity filter`);
  }

  /**
   * Remove words from the filter (for false positives)
   * @param words - Array of words to remove
   */
  removeWords(words: string[]) {
    this.filter.removeWords?.(...words);
    this.logger.log(`Removed ${words.length} words from profanity filter`);
  }
}
