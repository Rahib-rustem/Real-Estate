/**
 * Design System Spacing Tokens
 *
 * Base spacing unit: 4px (0.25rem)
 * Use these for margins, paddings, gaps, etc.
 */

export const spacing = {
  0: '0px',
  0.5: '2px',    // 0.125rem - Tiny gaps
  1: '4px',      // 0.25rem - Small gaps
  1.5: '6px',    // 0.375rem
  2: '8px',      // 0.5rem - Component padding
  2.5: '10px',   // 0.625rem
  3: '12px',     // 0.75rem - Card padding
  3.5: '14px',   // 0.875rem
  4: '16px',     // 1rem - Standard spacing
  5: '20px',     // 1.25rem
  6: '24px',     // 1.5rem - Section spacing
  7: '28px',     // 1.75rem
  8: '32px',     // 2rem - Large spacing
  9: '36px',     // 2.25rem
  10: '40px',    // 2.5rem
  11: '44px',    // 2.75rem
  12: '48px',    // 3rem - Section margins
  14: '56px',    // 3.5rem
  16: '64px',    // 4rem - Large section margins
  20: '80px',    // 5rem - Page margins
  24: '96px',    // 6rem - Hero spacing
  28: '112px',   // 7rem
  32: '128px',   // 8rem - Extra large spacing
  36: '144px',   // 9rem
  40: '160px',   // 10rem
  44: '176px',   // 11rem
  48: '192px',   // 12rem
  52: '208px',   // 13rem
  56: '224px',   // 14rem
  60: '240px',   // 15rem
  64: '256px',   // 16rem
  72: '288px',   // 18rem
  80: '320px',   // 20rem
  96: '384px',   // 24rem
} as const;

export type SpacingToken = typeof spacing;

/**
 * Common spacing patterns
 */
export const spacingPatterns = {
  // Component padding
  buttonPadding: {
    sm: { x: spacing[3], y: spacing[1] },
    md: { x: spacing[4], y: spacing[2] },
    lg: { x: spacing[6], y: spacing[3] },
  },

  // Card padding
  cardPadding: {
    sm: spacing[4],
    md: spacing[6],
    lg: spacing[8],
  },

  // Section spacing
  sectionSpacing: {
    sm: spacing[8],
    md: spacing[12],
    lg: spacing[16],
    xl: spacing[24],
  },

  // Grid gaps
  gridGap: {
    tight: spacing[2],
    normal: spacing[4],
    relaxed: spacing[6],
    loose: spacing[8],
  },
} as const;
