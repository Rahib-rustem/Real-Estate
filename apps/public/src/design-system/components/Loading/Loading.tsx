import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Loading Component
 *
 * Display a loading spinner to indicate ongoing processes.
 * Supports multiple sizes and variants.
 *
 * @example
 * // Basic loading spinner
 * <Loading />
 *
 * @example
 * // Large loading spinner with text
 * <Loading size="lg">Loading data...</Loading>
 *
 * @example
 * // Fullscreen loading overlay
 * <Loading fullscreen>Processing...</Loading>
 */

const loadingVariants = cva(
  [
    'inline-flex items-center justify-center gap-2',
  ],
  {
    variants: {
      size: {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg',
        xl: 'text-xl',
      },
      variant: {
        default: 'text-gray-900',
        primary: 'text-primary-600',
        white: 'text-white',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
);

export interface LoadingProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof loadingVariants> {
  /**
   * Whether to show as fullscreen overlay
   */
  fullscreen?: boolean;
}

/**
 * Loading Spinner SVG
 */
const Spinner = ({ size, className }: { size?: LoadingProps['size']; className?: string }) => {
  const dimensions = {
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32,
  }[size || 'md'];

  return (
    <svg
      className={cn('animate-spin', className)}
      width={dimensions}
      height={dimensions}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
};

export const Loading = forwardRef<HTMLDivElement, LoadingProps>(
  (
    {
      className,
      size,
      variant,
      fullscreen,
      children,
      ...props
    },
    ref
  ) => {
    if (fullscreen) {
      return (
        <div
          className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50"
          role="status"
          aria-live="polite"
          aria-label="Loading"
        >
          <div
            ref={ref}
            className={cn(loadingVariants({ size, variant }), className)}
            {...props}
          >
            <Spinner size={size} />
            {children && <span className="font-medium">{children}</span>}
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn(loadingVariants({ size, variant }), className)}
        role="status"
        aria-live="polite"
        aria-label="Loading"
        {...props}
      >
        <Spinner size={size} />
        {children && <span className="font-medium">{children}</span>}
      </div>
    );
  }
);

Loading.displayName = 'Loading';

/**
 * Skeleton Component
 *
 * Display skeleton placeholder while content is loading.
 * Useful for improving perceived performance.
 *
 * @example
 * // Basic skeleton
 * <Skeleton className="h-4 w-full" />
 *
 * @example
 * // Circle skeleton (for avatars)
 * <Skeleton variant="circle" className="h-12 w-12" />
 *
 * @example
 * // Card skeleton
 * <Card>
 *   <CardBody>
 *     <Skeleton className="h-4 w-3/4 mb-2" />
 *     <Skeleton className="h-4 w-1/2" />
 *   </CardBody>
 * </Card>
 */

const skeletonVariants = cva(
  [
    'animate-pulse bg-gray-200',
  ],
  {
    variants: {
      variant: {
        default: 'rounded',
        circle: 'rounded-full',
        text: 'rounded h-4',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface SkeletonProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(skeletonVariants({ variant }), className)}
        {...props}
      />
    );
  }
);

Skeleton.displayName = 'Skeleton';
