/**
 * Design System Tokens
 *
 * Central export for all design tokens
 */

export { colors, type ColorToken } from './colors';
export { typography, type TypographyToken } from './typography';
export { spacing, spacingPatterns, type SpacingToken } from './spacing';
export { borderRadius, type BorderRadiusToken } from './borderRadius';
export { shadows, type ShadowToken } from './shadows';

// Re-export all tokens as a single object
export const tokens = {
  colors: require('./colors').colors,
  typography: require('./typography').typography,
  spacing: require('./spacing').spacing,
  borderRadius: require('./borderRadius').borderRadius,
  shadows: require('./shadows').shadows,
} as const;
