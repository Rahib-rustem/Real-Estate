import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Container Component
 *
 * Responsive container for page layouts with max-width constraints.
 * Provides consistent spacing and responsive behavior.
 *
 * @example
 * // Standard container
 * <Container>
 *   <h1>Page Title</h1>
 *   <p>Content goes here</p>
 * </Container>
 *
 * @example
 * // Small container
 * <Container size="sm">
 *   <form>...</form>
 * </Container>
 */

const containerVariants = cva(
  [
    'w-full mx-auto',
  ],
  {
    variants: {
      size: {
        sm: 'max-w-3xl',      // 768px - narrow content (forms, articles)
        md: 'max-w-5xl',      // 1024px - medium content
        lg: 'max-w-7xl',      // 1280px - default (most pages)
        xl: 'max-w-screen-2xl', // 1536px - wide layouts
        full: 'max-w-full',   // No max width
      },
      padding: {
        none: '',
        default: 'px-4 sm:px-6 lg:px-8',
        sm: 'px-4',
        lg: 'px-6 lg:px-12',
      },
    },
    defaultVariants: {
      size: 'lg',
      padding: 'default',
    },
  }
);

export interface ContainerProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof containerVariants> {}

export const Container = forwardRef<HTMLDivElement, ContainerProps>(
  ({ className, size, padding, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(containerVariants({ size, padding }), className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Container.displayName = 'Container';
