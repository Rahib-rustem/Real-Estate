/**
 * Design System Tokens
 * Centralized design tokens for consistent styling across the admin panel
 */

export const colors = {
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
    800: '#166534',
    900: '#14532d',
  },
  error: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  },
  info: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
} as const;

export const spacing = {
  xs: '0.25rem', // 4px
  sm: '0.5rem', // 8px
  md: '0.75rem', // 12px
  lg: '1rem', // 16px
  xl: '1.5rem', // 24px
  '2xl': '2rem', // 32px
  '3xl': '3rem', // 48px
  '4xl': '4rem', // 64px
} as const;

export const borderRadius = {
  none: '0',
  sm: '0.25rem', // 4px
  md: '0.5rem', // 8px
  lg: '0.75rem', // 12px
  xl: '1rem', // 16px
  '2xl': '1.5rem', // 24px
  full: '9999px',
} as const;

export const shadows = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
  colored: {
    blue: '0 10px 15px -3px rgb(59 130 246 / 0.3), 0 4px 6px -4px rgb(59 130 246 / 0.3)',
    green: '0 10px 15px -3px rgb(34 197 94 / 0.3), 0 4px 6px -4px rgb(34 197 94 / 0.3)',
    red: '0 10px 15px -3px rgb(239 68 68 / 0.3), 0 4px 6px -4px rgb(239 68 68 / 0.3)',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
  },
  fontSize: {
    xs: '0.75rem', // 12px
    sm: '0.875rem', // 14px
    base: '1rem', // 16px
    lg: '1.125rem', // 18px
    xl: '1.25rem', // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem', // 36px
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2',
  },
} as const;

export const transitions = {
  duration: {
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
  },
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const;

export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
} as const;

// Component-specific tokens
export const components = {
  button: {
    sizes: {
      sm: {
        padding: `${spacing.sm} ${spacing.md}`,
        fontSize: typography.fontSize.sm,
        height: '2rem', // 32px
      },
      md: {
        padding: `${spacing.md} ${spacing.xl}`,
        fontSize: typography.fontSize.base,
        height: '2.5rem', // 40px
      },
      lg: {
        padding: `${spacing.lg} ${spacing['2xl']}`,
        fontSize: typography.fontSize.lg,
        height: '3rem', // 48px
      },
    },
    variants: {
      primary: {
        bg: `linear-gradient(to right, ${colors.primary[600]}, ${colors.primary[700]})`,
        hover: `linear-gradient(to right, ${colors.primary[700]}, ${colors.primary[800]})`,
        text: 'white',
        shadow: shadows.colored.blue,
      },
      success: {
        bg: `linear-gradient(to right, ${colors.success[600]}, ${colors.success[700]})`,
        hover: `linear-gradient(to right, ${colors.success[700]}, ${colors.success[800]})`,
        text: 'white',
        shadow: shadows.colored.green,
      },
      danger: {
        bg: `linear-gradient(to right, ${colors.error[600]}, ${colors.error[700]})`,
        hover: `linear-gradient(to right, ${colors.error[700]}, ${colors.error[800]})`,
        text: 'white',
        shadow: shadows.colored.red,
      },
      secondary: {
        bg: colors.gray[100],
        hover: colors.gray[200],
        text: colors.gray[700],
        shadow: shadows.sm,
      },
      ghost: {
        bg: 'transparent',
        hover: colors.gray[100],
        text: colors.gray[700],
        shadow: 'none',
      },
    },
  },
  card: {
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    bg: 'white',
    shadow: shadows.lg,
    border: `1px solid ${colors.gray[200]}`,
  },
  modal: {
    backdrop: {
      bg: 'rgba(0, 0, 0, 0.6)',
      blur: 'blur(4px)',
    },
    container: {
      borderRadius: borderRadius['2xl'],
      shadow: shadows['2xl'],
      bg: 'white',
      padding: spacing.xl,
      maxWidth: '28rem', // 448px
    },
  },
  table: {
    header: {
      bg: colors.gray[50],
      text: colors.gray[600],
      fontSize: typography.fontSize.xs,
      fontWeight: typography.fontWeight.medium,
      padding: `${spacing.md} ${spacing.xl}`,
    },
    cell: {
      padding: `${spacing.lg} ${spacing.xl}`,
      fontSize: typography.fontSize.sm,
      border: `1px solid ${colors.gray[200]}`,
    },
    row: {
      hover: colors.gray[50],
    },
  },
} as const;

// Export all tokens
export const designTokens = {
  colors,
  spacing,
  borderRadius,
  shadows,
  typography,
  transitions,
  zIndex,
  components,
} as const;

export type DesignTokens = typeof designTokens;

