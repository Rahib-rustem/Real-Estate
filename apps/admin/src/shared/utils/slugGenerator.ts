/**
 * Utility functions for generating and validating URL-friendly slugs
 * Based on SEO best practices:
 * - Use hyphens for word separation
 * - Lowercase only
 * - Remove special characters
 * - Limit length (3-5 words, ~60 characters)
 * - Remove stop words
 */

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'will', 'with', 'the', 'this', 'but', 'they', 'have',
  'had', 'what', 'said', 'each', 'which', 'their', 'time', 'if',
  'up', 'out', 'many', 'then', 'them', 'these', 'so', 'some', 'her',
  'would', 'make', 'like', 'into', 'him', 'has', 'two', 'more', 'very',
  'after', 'words', 'long', 'than', 'first', 'been', 'call', 'who',
  'oil', 'its', 'now', 'find', 'down', 'day', 'did', 'get', 'come',
  'made', 'may', 'part', 'az', 'ru', 'en', 've', 'və', 'ilə', 'olan',
  'olan', 'olan', 'olan', 'olan', 'olan', 'olan', 'olan', 'olan',
]);

/**
 * Transliterates Azerbaijani characters to ASCII
 */
function transliterateAz(text: string): string {
  const map: Record<string, string> = {
    'ə': 'e',
    'ı': 'i',
    'ö': 'o',
    'ü': 'u',
    'ğ': 'g',
    'ş': 's',
    'ç': 'c',
    'Ə': 'E',
    'I': 'I',
    'İ': 'I',
    'Ö': 'O',
    'Ü': 'U',
    'Ğ': 'G',
    'Ş': 'S',
    'Ç': 'C',
  };

  return text.replace(/[əıöüğşçƏIİÖÜĞŞÇ]/g, (char) => map[char] || char);
}

/**
 * Removes stop words from an array of words
 */
function removeStopWords(words: string[]): string[] {
  return words.filter((word) => !STOP_WORDS.has(word.toLowerCase()));
}

/**
 * Generates a URL-friendly slug from a title
 * @param title - The title to convert to a slug
 * @param maxLength - Maximum length of the slug (default: 60)
 * @param shouldRemoveStopWords - Whether to remove stop words (default: true)
 * @returns A URL-friendly slug
 */
export function generateSlug(
  title: string,
  maxLength: number = 60,
  shouldRemoveStopWords: boolean = true,
): string {
  if (!title || typeof title !== 'string') {
    return '';
  }

  // Transliterate Azerbaijani characters
  let slug = transliterateAz(title);

  // Convert to lowercase
  slug = slug.toLowerCase();

  // Remove special characters, keep only alphanumeric, spaces, and hyphens
  slug = slug.replace(/[^a-z0-9\s-]/g, '');

  // Replace multiple spaces/hyphens with single space
  slug = slug.replace(/[\s-]+/g, ' ');

  // Split into words
  let words = slug.trim().split(/\s+/).filter(Boolean);

  // Remove stop words if enabled
  if (shouldRemoveStopWords && words.length > 3) {
    words = removeStopWords(words);
  }

  // Join with hyphens
  slug = words.join('-');

  // Limit length
  if (slug.length > maxLength) {
    slug = slug.substring(0, maxLength);
    // Don't cut in the middle of a word
    const lastHyphen = slug.lastIndexOf('-');
    if (lastHyphen > 0) {
      slug = slug.substring(0, lastHyphen);
    }
  }

  // Remove leading/trailing hyphens
  slug = slug.replace(/^-+|-+$/g, '');

  return slug || 'untitled';
}

/**
 * Validates a slug
 * @param slug - The slug to validate
 * @returns Object with isValid flag and error message if invalid
 */
/** Error keys for translation - use t(errorKey) when displaying */
export const SLUG_ERROR_KEYS = {
  required: 'admin.slugRequired',
  empty: 'admin.slugEmpty',
  maxLength: 'admin.slugMaxLength',
  invalidChars: 'admin.slugInvalidChars',
  consecutiveHyphens: 'admin.slugConsecutiveHyphens',
  leadingTrailingHyphens: 'admin.slugLeadingTrailingHyphens',
} as const;

export function validateSlug(slug: string): { isValid: boolean; errorKey?: string } {
  if (!slug || typeof slug !== 'string') {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.required };
  }

  if (slug.length === 0) {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.empty };
  }

  if (slug.length > 100) {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.maxLength };
  }

  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.invalidChars };
  }

  if (slug.includes('--')) {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.consecutiveHyphens };
  }

  if (slug.startsWith('-') || slug.endsWith('-')) {
    return { isValid: false, errorKey: SLUG_ERROR_KEYS.leadingTrailingHyphens };
  }

  return { isValid: true };
}

/**
 * Checks if a slug is unique (client-side check - should also check server-side)
 * @param slug - The slug to check
 * @param existingSlugs - Array of existing slugs
 * @param currentSlug - Current slug (to exclude from check when editing)
 * @returns Whether the slug is unique
 */
export function isSlugUnique(
  slug: string,
  existingSlugs: string[],
  currentSlug?: string,
): boolean {
  if (!slug) return false;
  const normalizedSlug = slug.toLowerCase().trim();
  return !existingSlugs.some(
    (existing) => existing.toLowerCase().trim() === normalizedSlug && existing !== currentSlug,
  );
}

/**
 * Suggests a unique slug by appending a number if needed
 * @param baseSlug - The base slug
 * @param existingSlugs - Array of existing slugs
 * @returns A unique slug
 */
export function suggestUniqueSlug(baseSlug: string, existingSlugs: string[]): string {
  if (isSlugUnique(baseSlug, existingSlugs)) {
    return baseSlug;
  }

  let counter = 1;
  let suggestedSlug = `${baseSlug}-${counter}`;

  while (!isSlugUnique(suggestedSlug, existingSlugs)) {
    counter++;
    suggestedSlug = `${baseSlug}-${counter}`;
  }

  return suggestedSlug;
}
