/**
 * Single source of truth for promotion type display (bina.az order).
 * Use this everywhere: listing cards (PromotionBadge), cabinet "my listings",
 * active/scheduled promotion cards, promotion purchase modal.
 *
 * bina.az: İrəli çək 3 AZN, VIP et 5 AZN, Premium 7 AZN
 * Mapping:
 * - highlight     → İrəli çək / Star (⭐)  – 3 AZN
 * - featured     → VIP (💎 diamond)       – 5 AZN
 * - top_placement → Premium (👑 crown)    – 7 AZN
 */

export type PromotionTypeKey = 'highlight' | 'featured' | 'top_placement';

export interface PromotionDisplay {
  /** User-facing short name */
  label: string;
  /** Azerbaijani label for UI */
  labelAz: string;
  /** Emoji icon for lists/modals */
  icon: string;
  /** Tailwind classes for badges (e.g. bg-purple-100 text-purple-800) */
  color: string;
}

const PROMOTION_DISPLAY: Record<PromotionTypeKey, PromotionDisplay> = {
  highlight: {
    label: 'Star',
    labelAz: 'İrəli çək',
    icon: '⭐',
    color: 'bg-yellow-100 text-yellow-800',
  },
  featured: {
    label: 'VIP',
    labelAz: 'VIP Elan',
    icon: '💎',
    color: 'bg-purple-100 text-purple-800',
  },
  top_placement: {
    label: 'Premium',
    labelAz: 'Premium Elan',
    icon: '👑',
    color: 'bg-blue-100 text-blue-800',
  },
};

/** Normalize API type (e.g. HIGHLIGHT, highlight) to key */
function toKey(type: string): PromotionTypeKey {
  const lower = type?.toLowerCase();
  if (lower === 'highlight' || lower === 'featured' || lower === 'top_placement') {
    return lower as PromotionTypeKey;
  }
  return 'highlight';
}

/**
 * Get display config for a promotion type. Use everywhere for consistent Star/VIP/Premium icons and labels.
 */
export function getPromotionDisplay(type: string): PromotionDisplay {
  const key = toKey(type);
  return PROMOTION_DISPLAY[key] ?? PROMOTION_DISPLAY.highlight;
}

export { PROMOTION_DISPLAY };
