/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/shared/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/store/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/design-system/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/design-system/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Font families
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace'],
      },

      // Typography scale
      fontSize: {
        // Display sizes
        'display-2xl': ['72px', { lineHeight: '90px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-xl': ['60px', { lineHeight: '72px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg': ['48px', { lineHeight: '60px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-sm': ['30px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '600' }],
        // Heading sizes
        'h1': ['30px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'h2': ['24px', { lineHeight: '32px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'h3': ['20px', { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'h4': ['18px', { lineHeight: '26px', letterSpacing: '0', fontWeight: '600' }],
        'h5': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '600' }],
        'h6': ['14px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '600' }],
        // Body text
        'body-xl': ['20px', { lineHeight: '30px', letterSpacing: '0', fontWeight: '400' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '400' }],
        'body-xs': ['12px', { lineHeight: '18px', letterSpacing: '0', fontWeight: '400' }],
        // Label sizes
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
        'label-xs': ['10px', { lineHeight: '14px', letterSpacing: '0.02em', fontWeight: '500' }],
      },

      // Color system
      colors: {
        // Gray scale (primary UI colors)
        gray: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },

        // Brand primary (blue)
        primary: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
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
          500: '#22C55E',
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
          500: '#F59E0B',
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
          500: '#EF4444',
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
          500: '#3B82F6',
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
          500: '#D4AF37',
          600: '#FFBF00',
          700: '#CC9900',
          800: '#997300',
          900: '#664D00',
          start: '#D4AF37',
          end: '#FFBF00',
          text: '#8B6914',
          bg: '#FFF9E6',
        },

        premium: {
          50: '#EBF5FF',
          100: '#D1E9FF',
          200: '#A3D2FF',
          300: '#74BBFF',
          400: '#46A5FF',
          500: '#4A90E2',
          600: '#50C9C3',
          700: '#3A7BC8',
          800: '#2B5E9E',
          900: '#1C4074',
          start: '#4A90E2',
          end: '#50C9C3',
          text: '#2C5F8D',
          bg: '#EBF5FF',
        },

        marked: {
          50: '#F5F0FF',
          100: '#EDE7F6',
          200: '#D1C4E9',
          300: '#B39DDB',
          400: '#9575CD',
          500: '#9B59B6',
          600: '#B4A5D9',
          700: '#7E3F9B',
          800: '#5E2E75',
          900: '#3E1D4F',
          start: '#9B59B6',
          end: '#B4A5D9',
          text: '#6B3FA0',
          bg: '#F5F0FF',
        },

        // Legacy colors (keep for backwards compatibility)
        accent: {
          green: '#3db460',
          blue: '#4264fd',
        },
      },

      backgroundColor: {
        'warm': '#f8f8f8',
        'warm-light': '#f6f4f1',
      },

      backgroundImage: {
        // Gradient backgrounds for promoted listings
        'gradient-vip': 'linear-gradient(135deg, #D4AF37 0%, #FFBF00 100%)',
        'gradient-premium': 'linear-gradient(135deg, #4A90E2 0%, #50C9C3 100%)',
        'gradient-marked': 'linear-gradient(135deg, #9B59B6 0%, #B4A5D9 100%)',
      },

      // Border radius
      borderRadius: {
        xs: '2px',
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '24px',
        '3xl': '32px',
        full: '9999px',
      },

      // Shadow system
      boxShadow: {
        // Basic shadows
        xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
        sm: '0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)',
        md: '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
        lg: '0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)',
        xl: '0 20px 25px rgba(0, 0, 0, 0.1), 0 10px 10px rgba(0, 0, 0, 0.04)',
        '2xl': '0 25px 50px rgba(0, 0, 0, 0.15)',
        inner: 'inset 0 2px 4px rgba(0, 0, 0, 0.06)',
        // Card shadows
        'card': '0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.08)',
        // Promotion shadows
        'vip': '0 8px 24px rgba(212, 175, 55, 0.25), 0 4px 8px rgba(212, 175, 55, 0.15)',
        'vip-hover': '0 12px 32px rgba(212, 175, 55, 0.35), 0 6px 12px rgba(212, 175, 55, 0.25)',
        'premium': '0 8px 24px rgba(74, 144, 226, 0.25), 0 4px 8px rgba(74, 144, 226, 0.15)',
        'premium-hover': '0 12px 32px rgba(74, 144, 226, 0.35), 0 6px 12px rgba(74, 144, 226, 0.25)',
        'marked': '0 8px 24px rgba(155, 89, 182, 0.25), 0 4px 8px rgba(155, 89, 182, 0.15)',
        'marked-hover': '0 12px 32px rgba(155, 89, 182, 0.35), 0 6px 12px rgba(155, 89, 182, 0.25)',
        // Sheet/modal bottom drawer
        'sheet': '0 -4px 20px rgba(0, 0, 0, 0.15)',
        // Focus rings (accessibility)
        'focus': '0 0 0 3px rgba(59, 130, 246, 0.3)',
        'focus-error': '0 0 0 3px rgba(239, 68, 68, 0.3)',
        'focus-success': '0 0 0 3px rgba(34, 197, 94, 0.3)',
        none: 'none',
      },
    },
  },
  plugins: [],
}
