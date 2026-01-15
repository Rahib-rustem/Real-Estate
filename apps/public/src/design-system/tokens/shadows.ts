/**
 * Design System Shadow Tokens
 */

export const shadows = {
  // Basic shadows
  xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
  sm: '0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.1), 0 10px 10px rgba(0, 0, 0, 0.04)',

  // Elevated shadows (for modals, dropdowns)
  '2xl': '0 25px 50px rgba(0, 0, 0, 0.15)',

  // Inner shadow (for inputs, pressed states)
  inner: 'inset 0 2px 4px rgba(0, 0, 0, 0.06)',

  // Card shadows
  card: '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
  'card-hover': '0 4px 12px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.08)',

  // Promotion shadows (already established)
  vip: '0 8px 24px rgba(212, 175, 55, 0.25), 0 4px 8px rgba(212, 175, 55, 0.15)',
  'vip-hover': '0 12px 32px rgba(212, 175, 55, 0.35), 0 6px 12px rgba(212, 175, 55, 0.25)',

  premium: '0 8px 24px rgba(74, 144, 226, 0.25), 0 4px 8px rgba(74, 144, 226, 0.15)',
  'premium-hover': '0 12px 32px rgba(74, 144, 226, 0.35), 0 6px 12px rgba(74, 144, 226, 0.25)',

  marked: '0 8px 24px rgba(155, 89, 182, 0.25), 0 4px 8px rgba(155, 89, 182, 0.15)',
  'marked-hover': '0 12px 32px rgba(155, 89, 182, 0.35), 0 6px 12px rgba(155, 89, 182, 0.25)',

  // Focus rings (accessibility)
  focus: '0 0 0 3px rgba(59, 130, 246, 0.3)',
  'focus-error': '0 0 0 3px rgba(239, 68, 68, 0.3)',
  'focus-success': '0 0 0 3px rgba(34, 197, 94, 0.3)',

  // Remove shadow
  none: 'none',
} as const;

export type ShadowToken = typeof shadows;
