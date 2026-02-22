/**
 * Design System Typography Tokens
 *
 * Font families, sizes, weights, and line heights.
 */

export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
    display: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
    mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace'],
  },

  fontSize: {
    // Display sizes (hero sections, landing pages)
    'display-2xl': ['72px', { lineHeight: '90px', letterSpacing: '-0.02em', fontWeight: '700' }],
    'display-xl': ['60px', { lineHeight: '72px', letterSpacing: '-0.02em', fontWeight: '700' }],
    'display-lg': ['48px', { lineHeight: '60px', letterSpacing: '-0.02em', fontWeight: '700' }],
    'display-md': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
    'display-sm': ['30px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '600' }],

    // Heading sizes (section titles, card headers)
    'h1': ['30px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '600' }],
    'h2': ['24px', { lineHeight: '32px', letterSpacing: '-0.01em', fontWeight: '600' }],
    'h3': ['20px', { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' }],
    'h4': ['18px', { lineHeight: '26px', letterSpacing: '0', fontWeight: '600' }],
    'h5': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '600' }],
    'h6': ['14px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '600' }],

    // Body text sizes
    'body-xl': ['20px', { lineHeight: '30px', letterSpacing: '0', fontWeight: '400' }],
    'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '400' }],
    'body-md': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '400' }],
    'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '400' }],
    'body-xs': ['12px', { lineHeight: '18px', letterSpacing: '0', fontWeight: '400' }],

    // UI element sizes (buttons, labels, badges)
    'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '500' }],
    'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '500' }],
    'label-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
    'label-xs': ['10px', { lineHeight: '14px', letterSpacing: '0.02em', fontWeight: '500' }],
  },

  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },

  lineHeight: {
    none: '1',
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2',
  },

  letterSpacing: {
    tighter: '-0.02em',
    tight: '-0.01em',
    normal: '0',
    wide: '0.01em',
    wider: '0.02em',
    widest: '0.05em',
  },
} as const;

export type TypographyToken = typeof typography;
