/**
 * Design System Border Radius Tokens
 */

export const borderRadius = {
  none: '0',
  xs: '2px',     // Subtle rounding
  sm: '4px',     // Small elements (badges)
  md: '8px',     // Standard (cards, buttons)
  lg: '12px',    // Large cards
  xl: '16px',    // Extra large elements
  '2xl': '24px', // Very large elements
  '3xl': '32px', // Hero elements
  full: '9999px', // Pills, circles
} as const;

export type BorderRadiusToken = typeof borderRadius;
