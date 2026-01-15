# Professional Design System Guide
## Apartments.az Real Estate Platform

**Version:** 1.0
**Last Updated:** January 15, 2026
**Status:** 🚧 Planning Phase

---

## Table of Contents

1. [Introduction & Philosophy](#1-introduction--philosophy)
2. [Design Tokens](#2-design-tokens)
3. [Component Library Structure](#3-component-library-structure)
4. [Typography System](#4-typography-system)
5. [Color System](#5-color-system)
6. [Spacing & Layout](#6-spacing--layout)
7. [Component Specifications](#7-component-specifications)
8. [Implementation Plan](#8-implementation-plan)
9. [Documentation Strategy](#9-documentation-strategy)
10. [Testing & Quality Assurance](#10-testing--quality-assurance)

---

## 1. Introduction & Philosophy

### What is a Design System?

A design system is a comprehensive set of standards, components, and guidelines that ensure visual and functional consistency across your entire application. It serves as the single source of truth for design decisions.

### Why We Need a Design System

**Current State:**
- Components scattered across different files
- Inconsistent styling patterns
- Duplicate code (button styles, form styles, etc.)
- Hard to maintain visual consistency
- Slow development (recreating components each time)

**With Design System:**
- ✅ Consistent UI across entire platform
- ✅ Faster development (reusable components)
- ✅ Easier maintenance (change once, apply everywhere)
- ✅ Better developer experience
- ✅ Improved accessibility (built-in from start)
- ✅ Clear documentation for team growth

### Design Principles

1. **Consistency** - Same patterns used throughout the app
2. **Accessibility First** - WCAG 2.1 AA compliance minimum
3. **Scalability** - Easy to add new components
4. **Performance** - Optimized bundle sizes
5. **Developer Experience** - Easy to use, well-documented
6. **Brand Identity** - Reflects Apartments.az unique visual style

---

## 2. Design Tokens

Design tokens are the foundational values that power your entire design system. They're stored as CSS variables and Tailwind configuration.

### 2.1 Color Palette

#### Foundation Colors

```typescript
// /apps/public/src/design-system/tokens/colors.ts

export const colors = {
  // Neutral Grays (UI backgrounds, text, borders)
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

  // Brand Colors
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

  // Semantic Colors
  success: {
    50: '#F0FDF4',
    500: '#22C55E',  // Success green
    600: '#16A34A',
  },

  warning: {
    50: '#FFFBEB',
    500: '#F59E0B',  // Warning amber
    600: '#D97706',
  },

  error: {
    50: '#FEF2F2',
    500: '#EF4444',  // Error red
    600: '#DC2626',
  },

  info: {
    50: '#EFF6FF',
    500: '#3B82F6',  // Info blue
    600: '#2563EB',
  },

  // Promotion Colors (Already Established)
  vip: {
    50: '#FFF9E6',
    100: '#FFF3CC',
    500: '#D4AF37',  // Gold
    600: '#FFBF00',
    gradient: 'linear-gradient(135deg, #D4AF37 0%, #FFBF00 100%)',
  },

  premium: {
    50: '#EBF5FF',
    100: '#D1E9FF',
    500: '#4A90E2',  // Blue-teal
    600: '#50C9C3',
    gradient: 'linear-gradient(135deg, #4A90E2 0%, #50C9C3 100%)',
  },

  marked: {
    50: '#F5F0FF',
    100: '#EDE7F6',
    500: '#9B59B6',  // Purple
    600: '#B4A5D9',
    gradient: 'linear-gradient(135deg, #9B59B6 0%, #B4A5D9 100%)',
  },
};
```

#### Color Usage Guidelines

| Color | Usage | Example |
|-------|-------|---------|
| **gray-900** | Headings, strong emphasis | Page titles, section headers |
| **gray-700** | Body text | Descriptions, content |
| **gray-500** | Secondary text | Helper text, metadata |
| **gray-400** | Placeholders | Input placeholders |
| **gray-200** | Borders | Card borders, dividers |
| **gray-50** | Backgrounds | Page backgrounds, panels |
| **primary-500** | Primary actions | Main CTAs, links |
| **success-500** | Success states | Verified badges, success messages |
| **error-500** | Error states | Error messages, validation |
| **vip-gradient** | VIP promotions | VIP badges, VIP sections |
| **premium-gradient** | Premium promotions | Premium badges, Premium sections |

### 2.2 Typography Scale

```typescript
// /apps/public/src/design-system/tokens/typography.ts

export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
    display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
    mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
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
  },

  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
};
```

#### Typography Usage Guidelines

| Element | Size | Weight | Usage |
|---------|------|--------|-------|
| **Page Titles** | display-md (36px) | Bold | Main page headings |
| **Section Headers** | h2 (24px) | Semibold | Homepage sections |
| **Card Titles** | h4 (18px) | Semibold | Listing card titles |
| **Body Text** | body-md (16px) | Regular | Descriptions, content |
| **Small Text** | body-sm (14px) | Regular | Metadata, timestamps |
| **Button Text** | label-lg (14px) | Medium | All button labels |
| **Badge Text** | label-sm (11px) | Medium | Promotion badges |

### 2.3 Spacing Scale

```typescript
// /apps/public/src/design-system/tokens/spacing.ts

export const spacing = {
  // Base spacing unit: 4px (0.25rem)
  0: '0px',
  0.5: '2px',    // 0.125rem - Tiny gaps
  1: '4px',      // 0.25rem - Small gaps
  1.5: '6px',    // 0.375rem
  2: '8px',      // 0.5rem - Component padding
  2.5: '10px',   // 0.625rem
  3: '12px',     // 0.75rem - Card padding
  4: '16px',     // 1rem - Standard spacing
  5: '20px',     // 1.25rem
  6: '24px',     // 1.5rem - Section spacing
  8: '32px',     // 2rem - Large spacing
  10: '40px',    // 2.5rem
  12: '48px',    // 3rem - Section margins
  16: '64px',    // 4rem - Large section margins
  20: '80px',    // 5rem - Page margins
  24: '96px',    // 6rem - Hero spacing
  32: '128px',   // 8rem - Extra large spacing
};
```

#### Spacing Usage Guidelines

| Spacing | Usage | Example |
|---------|-------|---------|
| **2 (8px)** | Tight padding | Button padding, badge padding |
| **3 (12px)** | Standard padding | Input padding |
| **4 (16px)** | Card padding | ListingCard padding |
| **6 (24px)** | Component margins | Gap between cards |
| **8 (32px)** | Section padding | Section top/bottom padding |
| **12 (48px)** | Large section spacing | Homepage section margins |
| **16 (64px)** | Page margins | Container padding on desktop |

### 2.4 Border Radius

```typescript
// /apps/public/src/design-system/tokens/borderRadius.ts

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
};
```

### 2.5 Shadows

```typescript
// /apps/public/src/design-system/tokens/shadows.ts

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

  // Promotion shadows (already established)
  vip: '0 8px 24px rgba(212, 175, 55, 0.25), 0 4px 8px rgba(212, 175, 55, 0.15)',
  premium: '0 8px 24px rgba(74, 144, 226, 0.25), 0 4px 8px rgba(74, 144, 226, 0.15)',
  marked: '0 8px 24px rgba(155, 89, 182, 0.25), 0 4px 8px rgba(155, 89, 182, 0.15)',

  // Focus rings (accessibility)
  focus: '0 0 0 3px rgba(59, 130, 246, 0.3)',
  'focus-error': '0 0 0 3px rgba(239, 68, 68, 0.3)',
  'focus-success': '0 0 0 3px rgba(34, 197, 94, 0.3)',
};
```

---

## 3. Component Library Structure

### Directory Structure

```
/apps/public/src/design-system/
├── tokens/                      # Design tokens
│   ├── colors.ts
│   ├── typography.ts
│   ├── spacing.ts
│   ├── borderRadius.ts
│   ├── shadows.ts
│   └── index.ts
│
├── components/                  # Reusable components
│   ├── Button/
│   │   ├── Button.tsx
│   │   ├── Button.stories.tsx  # Storybook stories
│   │   ├── Button.test.tsx     # Unit tests
│   │   └── index.ts
│   │
│   ├── Input/
│   │   ├── Input.tsx
│   │   ├── Input.stories.tsx
│   │   ├── Input.test.tsx
│   │   └── index.ts
│   │
│   ├── Card/
│   │   ├── Card.tsx
│   │   ├── CardHeader.tsx
│   │   ├── CardBody.tsx
│   │   ├── CardFooter.tsx
│   │   ├── Card.stories.tsx
│   │   └── index.ts
│   │
│   ├── Badge/
│   ├── Select/
│   ├── Checkbox/
│   ├── Radio/
│   ├── Switch/
│   ├── Modal/
│   ├── Toast/
│   ├── Dropdown/
│   └── index.ts
│
├── layouts/                     # Layout components
│   ├── Container/
│   ├── Grid/
│   ├── Stack/
│   └── index.ts
│
├── utils/                       # Utility functions
│   ├── cn.ts                    # Class name merger (clsx + tailwind-merge)
│   ├── variants.ts              # Component variant system
│   └── index.ts
│
└── index.ts                     # Main export
```

### Component Categories

#### 1. **Form Components** (Highest Priority)
- Button (primary, secondary, ghost, link variants)
- Input (text, email, tel, number)
- Select (dropdown, multi-select)
- Checkbox
- Radio
- Switch/Toggle
- Textarea
- Label
- FormError
- FormHelper

#### 2. **Data Display**
- Card (basic, elevated, outlined)
- Badge (solid, outlined, subtle)
- Table (sortable, filterable)
- List (ordered, unordered, description)
- Avatar
- Stat (number display)

#### 3. **Feedback**
- Toast/Notification
- Alert (success, error, warning, info)
- Modal/Dialog
- Loading Spinner
- Progress Bar
- Skeleton

#### 4. **Navigation**
- Tabs
- Breadcrumbs
- Pagination
- Navbar
- Sidebar
- Menu/Dropdown

#### 5. **Layout**
- Container
- Grid
- Stack (vertical/horizontal)
- Divider
- Spacer

---

## 4. Typography System

### Implementation in Tailwind Config

```javascript
// /apps/public/tailwind.config.js

module.exports = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },
      fontSize: {
        // Display sizes
        'display-2xl': ['72px', { lineHeight: '90px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-xl': ['60px', { lineHeight: '72px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg': ['48px', { lineHeight: '60px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],

        // Heading sizes
        'h1': ['30px', { lineHeight: '38px', fontWeight: '600' }],
        'h2': ['24px', { lineHeight: '32px', fontWeight: '600' }],
        'h3': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'h4': ['18px', { lineHeight: '26px', fontWeight: '600' }],

        // Body text
        'body-lg': ['18px', { lineHeight: '28px' }],
        'body-md': ['16px', { lineHeight: '24px' }],
        'body-sm': ['14px', { lineHeight: '20px' }],
        'body-xs': ['12px', { lineHeight: '18px' }],
      },
    },
  },
};
```

### Typography Components

```tsx
// /apps/public/src/design-system/components/Typography/Heading.tsx

import { cn } from '@/design-system/utils';

interface HeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  size?: 'display-lg' | 'display-md' | 'h1' | 'h2' | 'h3' | 'h4';
  className?: string;
  children: React.ReactNode;
}

export function Heading({
  as: Tag = 'h2',
  size = 'h2',
  className,
  children
}: HeadingProps) {
  const sizeClasses = {
    'display-lg': 'text-display-lg',
    'display-md': 'text-display-md',
    'h1': 'text-h1',
    'h2': 'text-h2',
    'h3': 'text-h3',
    'h4': 'text-h4',
  };

  return (
    <Tag className={cn(
      'font-semibold text-gray-900',
      sizeClasses[size],
      className
    )}>
      {children}
    </Tag>
  );
}
```

```tsx
// /apps/public/src/design-system/components/Typography/Text.tsx

interface TextProps {
  size?: 'lg' | 'md' | 'sm' | 'xs';
  weight?: 'regular' | 'medium' | 'semibold';
  color?: 'primary' | 'secondary' | 'tertiary';
  className?: string;
  children: React.ReactNode;
}

export function Text({
  size = 'md',
  weight = 'regular',
  color = 'primary',
  className,
  children
}: TextProps) {
  const sizeClasses = {
    lg: 'text-body-lg',
    md: 'text-body-md',
    sm: 'text-body-sm',
    xs: 'text-body-xs',
  };

  const weightClasses = {
    regular: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
  };

  const colorClasses = {
    primary: 'text-gray-900',
    secondary: 'text-gray-700',
    tertiary: 'text-gray-500',
  };

  return (
    <p className={cn(
      sizeClasses[size],
      weightClasses[weight],
      colorClasses[color],
      className
    )}>
      {children}
    </p>
  );
}
```

---

## 5. Color System

### Color Token Implementation

```typescript
// /apps/public/src/design-system/tokens/colors.ts

export const colors = {
  // Base neutrals
  white: '#FFFFFF',
  black: '#000000',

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
    500: '#3B82F6',  // Main brand color
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },

  // Semantic colors
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
  },

  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
  },

  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
  },

  info: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
  },

  // Promotion colors (existing)
  vip: {
    50: '#FFF9E6',
    100: '#FFF3CC',
    500: '#D4AF37',
    600: '#FFBF00',
  },

  premium: {
    50: '#EBF5FF',
    100: '#D1E9FF',
    500: '#4A90E2',
    600: '#50C9C3',
  },

  marked: {
    50: '#F5F0FF',
    100: '#EDE7F6',
    500: '#9B59B6',
    600: '#B4A5D9',
  },
};
```

### Color Usage in Components

```tsx
// Example: Semantic color helper
export function getSemanticColor(variant: 'success' | 'error' | 'warning' | 'info') {
  const colors = {
    success: 'bg-success-50 text-success-700 border-success-200',
    error: 'bg-error-50 text-error-700 border-error-200',
    warning: 'bg-warning-50 text-warning-700 border-warning-200',
    info: 'bg-info-50 text-info-700 border-info-200',
  };

  return colors[variant];
}
```

---

## 6. Spacing & Layout

### Container System

```tsx
// /apps/public/src/design-system/layouts/Container.tsx

interface ContainerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  padding?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Container({
  size = 'lg',
  padding = true,
  children,
  className
}: ContainerProps) {
  const sizeClasses = {
    sm: 'max-w-3xl',    // 768px
    md: 'max-w-5xl',    // 1024px
    lg: 'max-w-7xl',    // 1280px
    xl: 'max-w-screen-2xl', // 1536px
    full: 'max-w-full',
  };

  return (
    <div className={cn(
      'mx-auto',
      sizeClasses[size],
      padding && 'px-4 sm:px-6 lg:px-8',
      className
    )}>
      {children}
    </div>
  );
}
```

### Grid System

```tsx
// /apps/public/src/design-system/layouts/Grid.tsx

interface GridProps {
  cols?: 1 | 2 | 3 | 4 | 6 | 12;
  gap?: 2 | 4 | 6 | 8;
  children: React.ReactNode;
  className?: string;
}

export function Grid({ cols = 4, gap = 6, children, className }: GridProps) {
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    6: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6',
    12: 'grid-cols-12',
  };

  const gapClasses = {
    2: 'gap-2',
    4: 'gap-4',
    6: 'gap-6',
    8: 'gap-8',
  };

  return (
    <div className={cn(
      'grid',
      colClasses[cols],
      gapClasses[gap],
      className
    )}>
      {children}
    </div>
  );
}
```

### Stack (Flexbox) System

```tsx
// /apps/public/src/design-system/layouts/Stack.tsx

interface StackProps {
  direction?: 'horizontal' | 'vertical';
  gap?: 2 | 4 | 6 | 8;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  children: React.ReactNode;
  className?: string;
}

export function Stack({
  direction = 'vertical',
  gap = 4,
  align = 'start',
  justify = 'start',
  children,
  className,
}: StackProps) {
  const directionClass = direction === 'vertical' ? 'flex-col' : 'flex-row';

  const gapClasses = {
    2: 'gap-2',
    4: 'gap-4',
    6: 'gap-6',
    8: 'gap-8',
  };

  const alignClasses = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch',
  };

  const justifyClasses = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
  };

  return (
    <div className={cn(
      'flex',
      directionClass,
      gapClasses[gap],
      alignClasses[align],
      justifyClasses[justify],
      className
    )}>
      {children}
    </div>
  );
}
```

---

## 7. Component Specifications

### 7.1 Button Component

**Full Implementation:**

```tsx
// /apps/public/src/design-system/components/Button/Button.tsx

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

const buttonVariants = cva(
  // Base styles (applied to all buttons)
  'inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        primary: 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800',
        secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300',
        outline: 'border-2 border-gray-300 bg-transparent hover:bg-gray-50 active:bg-gray-100',
        ghost: 'bg-transparent hover:bg-gray-100 active:bg-gray-200',
        link: 'bg-transparent underline-offset-4 hover:underline text-primary-600',
        danger: 'bg-error-600 text-white hover:bg-error-700 active:bg-error-800',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4 text-base',
        lg: 'h-12 px-6 text-lg',
        xl: 'h-14 px-8 text-xl',
      },
      fullWidth: {
        true: 'w-full',
        false: 'w-auto',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant,
    size,
    fullWidth,
    isLoading,
    leftIcon,
    rightIcon,
    children,
    disabled,
    ...props
  }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, fullWidth, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {leftIcon && <span className="mr-2">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="ml-2">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
```

**Usage Examples:**

```tsx
// Primary button
<Button variant="primary" size="md">
  Create Listing
</Button>

// Secondary button with icon
<Button variant="secondary" leftIcon={<SearchIcon />}>
  Search
</Button>

// Loading state
<Button variant="primary" isLoading>
  Saving...
</Button>

// Full width
<Button variant="primary" fullWidth>
  Continue
</Button>

// Danger button
<Button variant="danger" onClick={handleDelete}>
  Delete Account
</Button>
```

### 7.2 Input Component

```tsx
// /apps/public/src/design-system/components/Input/Input.tsx

import { forwardRef, InputHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

const inputVariants = cva(
  'w-full rounded-md border bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-gray-300 focus:border-primary-500 focus:ring-primary-500',
        error: 'border-error-500 focus:border-error-500 focus:ring-error-500',
        success: 'border-success-500 focus:border-success-500 focus:ring-success-500',
      },
      size: {
        sm: 'h-8 text-sm',
        md: 'h-10 text-base',
        lg: 'h-12 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface InputProps
  extends InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {
  label?: string;
  error?: string;
  helperText?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({
    className,
    variant,
    size,
    label,
    error,
    helperText,
    leftElement,
    rightElement,
    id,
    ...props
  }, ref) => {
    const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;
    const hasError = !!error;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {leftElement && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {leftElement}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            className={cn(
              inputVariants({ variant: hasError ? 'error' : variant, size }),
              leftElement && 'pl-10',
              rightElement && 'pr-10',
              className
            )}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {rightElement}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-1 text-sm text-error-600">
            {error}
          </p>
        )}

        {helperText && !error && (
          <p className="mt-1 text-sm text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
```

**Usage Examples:**

```tsx
// Basic input
<Input
  label="Email"
  type="email"
  placeholder="Enter your email"
/>

// Input with error
<Input
  label="Password"
  type="password"
  error="Password must be at least 8 characters"
/>

// Input with icon
<Input
  label="Search"
  leftElement={<SearchIcon />}
  placeholder="Search listings..."
/>

// Input with helper text
<Input
  label="Phone"
  helperText="Format: +994 XX XXX XX XX"
/>
```

### 7.3 Card Component

```tsx
// /apps/public/src/design-system/components/Card/Card.tsx

import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

const cardVariants = cva(
  'rounded-lg overflow-hidden transition-all',
  {
    variants: {
      variant: {
        default: 'bg-white border border-gray-200',
        elevated: 'bg-white shadow-md',
        outlined: 'bg-white border-2 border-gray-300',
        ghost: 'bg-transparent',
      },
      padding: {
        none: '',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      hover: {
        true: 'hover:shadow-lg cursor-pointer',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      hover: false,
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, hover, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(cardVariants({ variant, padding, hover }), className)}
        {...props}
      />
    );
  }
);

Card.displayName = 'Card';

// Card sub-components
export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4 border-b border-gray-200', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4', className)} {...props} />
  )
);
CardBody.displayName = 'CardBody';

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('px-6 py-4 border-t border-gray-200 bg-gray-50', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';
```

**Usage Examples:**

```tsx
// Basic card
<Card>
  <CardHeader>
    <h3 className="text-lg font-semibold">Featured Listing</h3>
  </CardHeader>
  <CardBody>
    <p>Listing details go here...</p>
  </CardBody>
  <CardFooter>
    <Button>View Details</Button>
  </CardFooter>
</Card>

// Elevated card with hover
<Card variant="elevated" hover>
  Content here
</Card>

// No padding card (for images)
<Card padding="none">
  <img src="..." alt="..." />
  <div className="p-4">
    <h3>Title</h3>
  </div>
</Card>
```

### 7.4 Badge Component

```tsx
// /apps/public/src/design-system/components/Badge/Badge.tsx

import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-gray-100 text-gray-700',
        primary: 'bg-primary-100 text-primary-700',
        success: 'bg-success-100 text-success-700',
        error: 'bg-error-100 text-error-700',
        warning: 'bg-warning-100 text-warning-700',
        vip: 'bg-gradient-vip text-white',
        premium: 'bg-gradient-premium text-white',
        marked: 'bg-gradient-marked text-white',
      },
      size: {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-sm',
        lg: 'px-3 py-1.5 text-base',
      },
      outlined: {
        true: 'bg-transparent border',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'default',
        outlined: true,
        className: 'border-gray-300 text-gray-700',
      },
      {
        variant: 'primary',
        outlined: true,
        className: 'border-primary-300 text-primary-700',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'md',
      outlined: false,
    },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, size, outlined, icon, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, size, outlined }), className)}
        {...props}
      >
        {icon && <span className="mr-1">{icon}</span>}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
```

**Usage Examples:**

```tsx
// Status badges
<Badge variant="success">Active</Badge>
<Badge variant="error">Expired</Badge>
<Badge variant="warning">Pending</Badge>

// Promotion badges
<Badge variant="vip" size="lg" icon={<CrownIcon />}>
  VIP
</Badge>

<Badge variant="premium" icon={<DiamondIcon />}>
  Premium
</Badge>

// Outlined badge
<Badge variant="primary" outlined>
  New
</Badge>
```

### 7.5 Select Component

```tsx
// /apps/public/src/design-system/components/Select/Select.tsx

import { forwardRef, SelectHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

const selectVariants = cva(
  'w-full rounded-md border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 transition-colors appearance-none',
  {
    variants: {
      variant: {
        default: 'border-gray-300 focus:border-primary-500 focus:ring-primary-500',
        error: 'border-error-500 focus:border-error-500 focus:ring-error-500',
      },
      size: {
        sm: 'h-8 text-sm',
        md: 'h-10 text-base',
        lg: 'h-12 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement>,
    VariantProps<typeof selectVariants> {
  label?: string;
  error?: string;
  helperText?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({
    className,
    variant,
    size,
    label,
    error,
    helperText,
    options,
    id,
    ...props
  }, ref) => {
    const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;
    const hasError = !!error;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            className={cn(
              selectVariants({ variant: hasError ? 'error' : variant, size }),
              'pr-10', // Space for dropdown arrow
              className
            )}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Dropdown arrow */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {error && (
          <p className="mt-1 text-sm text-error-600">
            {error}
          </p>
        )}

        {helperText && !error && (
          <p className="mt-1 text-sm text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
```

---

## 8. Implementation Plan

### Phase 1: Foundation Setup (Week 1)

**Tasks:**
1. ✅ Create `/design-system` directory structure
2. ✅ Set up design tokens (colors, typography, spacing)
3. ✅ Update Tailwind config with tokens
4. ✅ Install required dependencies:
   ```bash
   npm install class-variance-authority clsx tailwind-merge
   npm install -D @types/react
   ```
5. ✅ Create utility functions (`cn`, `variants`)
6. ✅ Set up Storybook (optional but recommended)

**Deliverables:**
- Design token files
- Updated tailwind.config.js
- Utility functions ready

### Phase 2: Core Components (Week 2-3)

**Priority Order:**

**Week 2: Form Components (HIGHEST PRIORITY)**
- Button (all variants)
- Input (text, email, tel, number)
- Select
- Checkbox
- Radio
- Switch
- Label, FormError, FormHelper

**Week 3: Data Display & Feedback**
- Card (+ CardHeader, CardBody, CardFooter)
- Badge
- Alert (success, error, warning, info)
- Toast/Notification system
- Loading Spinner
- Skeleton loaders

**Deliverables:**
- Fully tested, accessible components
- Storybook stories for each component
- TypeScript types
- Usage documentation

### Phase 3: Navigation & Layout (Week 4)

**Components:**
- Container
- Grid
- Stack
- Tabs
- Breadcrumbs
- Pagination
- Dropdown/Menu

**Deliverables:**
- Layout components
- Navigation components
- Responsive behavior tested

### Phase 4: Migration & Documentation (Week 5)

**Tasks:**
1. Migrate existing components to design system
2. Replace old button styles with new Button component
3. Replace form inputs with new Input/Select components
4. Update ListingCard to use new Card component
5. Create migration guide
6. Write comprehensive documentation
7. Create component usage examples

**Deliverables:**
- All existing components migrated
- No duplicate component code
- Complete documentation
- Team training materials

### Phase 5: Advanced Components (Week 6+)

**Components:**
- Modal/Dialog
- Drawer/Sidebar
- Table (sortable, filterable)
- DatePicker
- FileUpload
- Autocomplete
- Combobox

---

## 9. Documentation Strategy

### Component Documentation Template

Each component should have:

```markdown
# Component Name

## Description
Brief description of what the component does and when to use it.

## Usage

\`\`\`tsx
import { ComponentName } from '@/design-system';

<ComponentName variant="primary" size="md">
  Content
</ComponentName>
\`\`\`

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| variant | 'primary' \| 'secondary' | 'primary' | Visual style variant |
| size | 'sm' \| 'md' \| 'lg' | 'md' | Component size |

## Variants

### Primary
[Visual example]

### Secondary
[Visual example]

## Accessibility

- Keyboard navigation supported
- Screen reader tested
- ARIA attributes included

## Examples

### Basic Usage
[Code example]

### With Icons
[Code example]

### Loading State
[Code example]
```

### Storybook Setup

```bash
# Install Storybook
npx storybook@latest init

# Run Storybook
npm run storybook
```

**Example Story:**

```tsx
// /apps/public/src/design-system/components/Button/Button.stories.tsx

import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'link', 'danger'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: 'Primary Button',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'Secondary Button',
  },
};

export const Loading: Story = {
  args: {
    variant: 'primary',
    isLoading: true,
    children: 'Loading...',
  },
};

export const WithIcon: Story = {
  args: {
    variant: 'primary',
    leftIcon: <span>🔍</span>,
    children: 'Search',
  },
};
```

---

## 10. Testing & Quality Assurance

### Unit Testing

```tsx
// /apps/public/src/design-system/components/Button/Button.test.tsx

import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders children correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('handles click events', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables button when disabled prop is true', () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByText('Click me')).toBeDisabled();
  });

  it('shows loading state', () => {
    render(<Button isLoading>Loading</Button>);
    expect(screen.getByText('Loading')).toBeInTheDocument();
    // Check for spinner
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('applies correct variant classes', () => {
    const { rerender } = render(<Button variant="primary">Primary</Button>);
    expect(screen.getByText('Primary')).toHaveClass('bg-primary-600');

    rerender(<Button variant="secondary">Secondary</Button>);
    expect(screen.getByText('Secondary')).toHaveClass('bg-gray-100');
  });
});
```

### Accessibility Testing

```tsx
// Accessibility checklist for each component:

// ✅ Keyboard navigation
// ✅ Screen reader support (ARIA labels)
// ✅ Focus indicators
// ✅ Color contrast (WCAG AA minimum)
// ✅ Touch target size (44×44px minimum)
// ✅ Error states announced
// ✅ Loading states announced

// Example: Button accessibility
<button
  type="button"
  aria-label="Search listings"
  aria-busy={isLoading}
  disabled={disabled}
  className="..."
>
  {children}
</button>
```

### Visual Regression Testing

```bash
# Install Chromatic (for visual testing)
npm install --save-dev chromatic

# Run visual tests
npm run chromatic
```

---

## 11. Utility Functions

### Class Name Merger (cn)

```typescript
// /apps/public/src/design-system/utils/cn.ts

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges class names intelligently
 * Combines clsx (conditional classes) with tailwind-merge (deduplicates Tailwind classes)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Usage:
cn('px-4 py-2', 'px-6') // => 'px-6 py-2' (px-6 overrides px-4)
cn('text-red-500', condition && 'text-blue-500') // => 'text-blue-500' if condition is true
```

### Component Variant System

```typescript
// Already using class-variance-authority (cva)
// See Button component example above
```

---

## 12. Best Practices

### DO's ✅

1. **Use Design Tokens**
   ```tsx
   // ✅ Good
   <div className="text-gray-700 bg-gray-50">

   // ❌ Bad
   <div className="text-[#374151] bg-[#F9FAFB]">
   ```

2. **Use Semantic Color Names**
   ```tsx
   // ✅ Good
   <Badge variant="success">Active</Badge>

   // ❌ Bad
   <Badge className="bg-green-500">Active</Badge>
   ```

3. **Compose Components**
   ```tsx
   // ✅ Good
   <Card>
     <CardHeader>Title</CardHeader>
     <CardBody>Content</CardBody>
   </Card>

   // ❌ Bad
   <div className="bg-white rounded-lg p-6">
     <div className="border-b pb-4">Title</div>
     <div className="pt-4">Content</div>
   </div>
   ```

4. **Use TypeScript Types**
   ```tsx
   // ✅ Good
   interface ButtonProps {
     variant: 'primary' | 'secondary';
     size: 'sm' | 'md' | 'lg';
   }

   // ❌ Bad
   function Button(props: any) { }
   ```

5. **Follow Accessibility Guidelines**
   ```tsx
   // ✅ Good
   <button aria-label="Close dialog" onClick={onClose}>
     <XIcon />
   </button>

   // ❌ Bad
   <div onClick={onClose}>
     <XIcon />
   </div>
   ```

### DON'Ts ❌

1. **Don't Create One-Off Components**
   - Use existing design system components
   - If needed, extend existing components

2. **Don't Use Arbitrary Values**
   - Use design tokens from Tailwind config
   - Avoid `className="p-[13px]"` type values

3. **Don't Duplicate Styles**
   - Reuse components instead of copying styles
   - Create variants if needed

4. **Don't Skip Accessibility**
   - Always include ARIA labels
   - Test with keyboard navigation
   - Check color contrast

5. **Don't Ignore TypeScript Errors**
   - Fix type errors immediately
   - Don't use `any` type

---

## 13. Migration Guide

### Step-by-Step Migration

#### Step 1: Install Dependencies

```bash
cd /Users/rahib/Desktop/generals/realestate/apps/public

# Install required packages
npm install class-variance-authority clsx tailwind-merge

# Install Storybook (optional)
npx storybook@latest init
```

#### Step 2: Create Directory Structure

```bash
mkdir -p src/design-system/{tokens,components,layouts,utils}
```

#### Step 3: Set Up Design Tokens

```bash
# Create token files
touch src/design-system/tokens/{colors,typography,spacing,borderRadius,shadows,index}.ts
```

#### Step 4: Update Tailwind Config

```javascript
// /apps/public/tailwind.config.js - ADD to existing config

module.exports = {
  theme: {
    extend: {
      // Add design tokens here (see Section 2)
      colors: { /* ... */ },
      fontSize: { /* ... */ },
      spacing: { /* ... */ },
      borderRadius: { /* ... */ },
      boxShadow: { /* ... */ },
    },
  },
};
```

#### Step 5: Create Core Components

Start with Button, Input, Card (see Section 7 for full implementations)

#### Step 6: Migrate Existing Code

**Example: Migrating a button**

```tsx
// ❌ BEFORE (old code)
<button className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
  Click me
</button>

// ✅ AFTER (using design system)
import { Button } from '@/design-system';

<Button variant="primary" size="md">
  Click me
</Button>
```

**Example: Migrating ListingCard**

```tsx
// ❌ BEFORE
<div className="bg-white rounded-lg shadow-md p-4">
  <h3 className="text-lg font-semibold">{title}</h3>
  <p className="text-gray-600">{description}</p>
</div>

// ✅ AFTER
import { Card, CardBody, Heading, Text } from '@/design-system';

<Card variant="elevated" hover>
  <CardBody>
    <Heading as="h3" size="h3">{title}</Heading>
    <Text color="secondary">{description}</Text>
  </CardBody>
</Card>
```

---

## 14. Quick Start Checklist

### Immediate Next Steps

- [ ] **Week 1: Foundation**
  - [ ] Create `/design-system` directory structure
  - [ ] Install dependencies (cva, clsx, tailwind-merge)
  - [ ] Create design token files
  - [ ] Update tailwind.config.js
  - [ ] Create utility functions (cn)

- [ ] **Week 2: Core Form Components**
  - [ ] Button component (all variants)
  - [ ] Input component
  - [ ] Select component
  - [ ] Checkbox component
  - [ ] Radio component
  - [ ] Create Storybook stories

- [ ] **Week 3: Data Display**
  - [ ] Card component
  - [ ] Badge component
  - [ ] Alert component
  - [ ] Toast system
  - [ ] Loading states

- [ ] **Week 4: Layout & Navigation**
  - [ ] Container component
  - [ ] Grid component
  - [ ] Stack component
  - [ ] Tabs component
  - [ ] Pagination component

- [ ] **Week 5: Migration**
  - [ ] Migrate existing buttons
  - [ ] Migrate existing forms
  - [ ] Migrate ListingCard
  - [ ] Update homepage components
  - [ ] Documentation

---

## 15. Resources & References

### Tools & Libraries

- **Tailwind CSS:** https://tailwindcss.com/docs
- **class-variance-authority:** https://cva.style/docs
- **Radix UI (headless components):** https://www.radix-ui.com/
- **Storybook:** https://storybook.js.org/
- **React Aria (accessibility):** https://react-spectrum.adobe.com/react-aria/

### Design System Examples

- **Shadcn UI:** https://ui.shadcn.com/ (Excellent reference)
- **Chakra UI:** https://chakra-ui.com/
- **Material UI:** https://mui.com/
- **Ant Design:** https://ant.design/

### Accessibility Resources

- **WCAG Guidelines:** https://www.w3.org/WAI/WCAG21/quickref/
- **WebAIM:** https://webaim.org/
- **A11y Project:** https://www.a11y-project.com/

---

## Summary

This design system guide provides:

✅ **Complete design token system** (colors, typography, spacing, shadows)
✅ **Component library structure** (buttons, inputs, cards, badges, etc.)
✅ **Full component implementations** with TypeScript
✅ **Accessibility-first approach** (WCAG 2.1 AA compliance)
✅ **5-week implementation plan** (foundation → components → migration)
✅ **Testing strategies** (unit tests, visual regression, accessibility)
✅ **Documentation templates** (Storybook, markdown)
✅ **Migration guide** (step-by-step existing code migration)

**Next Steps:**
1. Review this guide with your team
2. Start with Phase 1 (Foundation Setup)
3. Implement core form components (Button, Input, Select)
4. Begin migrating existing components
5. Build out remaining components as needed

This system will ensure **consistency, scalability, and maintainability** across your entire platform.

---

**Questions or need clarification?**
Refer to specific sections above or ask for code examples for any component.
