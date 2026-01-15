/**
 * Design System Color Tokens
 *
 * This file defines all color values used throughout the application.
 * Use these tokens in Tailwind config and component styling.
 */

export const colors = {
  // Base colors
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  // Neutral grays (UI backgrounds, text, borders)
  gray: {
    50: '#F9FAFB',   // Lightest backgrounds
    100: '#F3F4F6',  // Light backgrounds
    200: '#E5E7EB',  // Borders
    300: '#D1D5DB',  // Disabled states
    400: '#9CA3AF',  // Placeholders
    500: '#6B7280',  // Secondary text
    600: '#4B5563',  // Primary text
    700: '#374151',  // Headings
    800: '#1F2937',  // Strong emphasis
    900: '#111827',  // Maximum contrast
  },

  // Brand primary (blue)
  primary: {
    50: '#EFF6FF',   // Light blue backgrounds
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',  // Primary brand blue
    600: '#2563EB',  // Primary button hover
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },

  // Semantic colors
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',  // Success green
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
  },

  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',  // Warning amber
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
  },

  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',  // Error red
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
  },

  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',  // Info blue
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },

  // Promotion colors (already established)
  vip: {
    50: '#FFF9E6',
    100: '#FFF3CC',
    200: '#FFE799',
    300: '#FFDB66',
    400: '#FFCF33',
    500: '#D4AF37',  // Gold
    600: '#FFBF00',
    700: '#CC9900',
    800: '#997300',
    900: '#664D00',
  },

  premium: {
    50: '#EBF5FF',
    100: '#D1E9FF',
    200: '#A3D2FF',
    300: '#74BBFF',
    400: '#46A5FF',
    500: '#4A90E2',  // Blue-teal
    600: '#50C9C3',
    700: '#3A7BC8',
    800: '#2B5E9E',
    900: '#1C4074',
  },

  marked: {
    50: '#F5F0FF',
    100: '#EDE7F6',
    200: '#D1C4E9',
    300: '#B39DDB',
    400: '#9575CD',
    500: '#9B59B6',  // Purple
    600: '#B4A5D9',
    700: '#7E3F9B',
    800: '#5E2E75',
    900: '#3E1D4F',
  },
} as const;

export type ColorToken = typeof colors;
