import { Injectable, Logger } from '@nestjs/common';
const Filter = require('bad-words');

export interface ProfanityCheckResult {
  isProfane: boolean;
  cleanedText: string;
  detectedWords: string[];
}

@Injectable()
export class ProfanityDetectionService {
  private readonly logger = new Logger(ProfanityDetectionService.name);
  private filter: any;

  constructor() {
    this.filter = new Filter();

    // Add Azerbaijani profanity and inappropriate words
    this.addAzerbaijaniWords();

    // Add Russian profanity
    this.addRussianWords();

    // Add sexual/escort service related keywords
    this.addSexualKeywords();

    // Add scam-related keywords
    this.addScamKeywords();

    this.logger.log('✅ Profanity detection service initialized');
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
  containsProfanity(text: string): boolean {
    if (!text) return false;
    return this.filter.isProfane(text);
  }

  /**
   * Get cleaned version of text with profanity replaced by asterisks
   * @param text - Text to clean
   * @returns string - Cleaned text
   */
  cleanText(text: string): string {
    if (!text) return text;
    return this.filter.clean(text);
  }

  /**
   * Comprehensive profanity check with detailed results
   * @param text - Text to check
   * @returns ProfanityCheckResult with details
   */
  checkText(text: string): ProfanityCheckResult {
    if (!text) {
      return {
        isProfane: false,
        cleanedText: text,
        detectedWords: [],
      };
    }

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
  checkMultipleTexts(texts: string[]): ProfanityCheckResult[] {
    return texts.map((text) => this.checkText(text));
  }

  /**
   * Check if any of the provided texts contains profanity
   * @param texts - Array of texts to check
   * @returns true if any text is profane
   */
  anyContainsProfanity(texts: string[]): boolean {
    return texts.some((text) => this.containsProfanity(text));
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
    this.filter.removeWords(...words);
    this.logger.log(`Removed ${words.length} words from profanity filter`);
  }
}
