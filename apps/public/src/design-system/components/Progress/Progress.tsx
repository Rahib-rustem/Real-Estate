import { forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Progress Component
 *
 * Display progress bars with various styles and states.
 *
 * @example
 * // Basic progress
 * <Progress value={60} />
 *
 * @example
 * // With label
 * <Progress value={75} showLabel />
 *
 * @example
 * // Indeterminate
 * <Progress indeterminate />
 */

const progressVariants = cva(
  ['w-full overflow-hidden rounded-full bg-gray-200'],
  {
    variants: {
      size: {
        sm: 'h-1',
        md: 'h-2',
        lg: 'h-3',
        xl: 'h-4',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

const progressBarVariants = cva(
  ['h-full rounded-full transition-all duration-300'],
  {
    variants: {
      variant: {
        default: 'bg-primary-600',
        success: 'bg-success-600',
        warning: 'bg-warning-600',
        error: 'bg-error-600',
        info: 'bg-info-600',
      },
      indeterminate: {
        true: 'animate-indeterminate',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      indeterminate: false,
    },
  }
);

export interface ProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    VariantProps<typeof progressVariants>,
    VariantProps<typeof progressBarVariants> {
  /**
   * Progress value (0-100)
   */
  value?: number;

  /**
   * Maximum value
   * @default 100
   */
  max?: number;

  /**
   * Show percentage label
   */
  showLabel?: boolean;

  /**
   * Custom label formatter
   */
  formatLabel?: (value: number, max: number) => string;

  /**
   * Indeterminate loading state
   */
  indeterminate?: boolean;

  /**
   * Striped animation
   */
  striped?: boolean;

  /**
   * Animate stripes
   */
  animated?: boolean;
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      className,
      value = 0,
      max = 100,
      size,
      variant,
      showLabel = false,
      formatLabel,
      indeterminate = false,
      striped = false,
      animated = false,
      ...props
    },
    ref
  ) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
    const label = formatLabel
      ? formatLabel(value, max)
      : `${Math.round(percentage)}%`;

    return (
      <div className={cn('relative', className)}>
        <div
          ref={ref}
          role="progressbar"
          aria-valuenow={indeterminate ? undefined : value}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-label={indeterminate ? 'Loading' : label}
          className={progressVariants({ size })}
          {...props}
        >
          <div
            className={cn(
              progressBarVariants({ variant, indeterminate }),
              striped &&
                'bg-stripes bg-[length:1rem_1rem]',
              animated && striped && 'animate-stripes'
            )}
            style={{
              width: indeterminate ? '50%' : `${percentage}%`,
            }}
          />
        </div>

        {showLabel && !indeterminate && (
          <span className="absolute right-0 -top-6 text-sm font-medium text-gray-700">
            {label}
          </span>
        )}
      </div>
    );
  }
);

Progress.displayName = 'Progress';

/**
 * CircularProgress Component
 *
 * Circular progress indicator.
 */
export interface CircularProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * Progress value (0-100)
   */
  value?: number;

  /**
   * Size in pixels
   * @default 40
   */
  size?: number;

  /**
   * Stroke width in pixels
   * @default 4
   */
  strokeWidth?: number;

  /**
   * Color variant
   */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';

  /**
   * Show percentage in center
   */
  showLabel?: boolean;

  /**
   * Indeterminate loading state
   */
  indeterminate?: boolean;
}

const circularColors = {
  default: 'text-primary-600',
  success: 'text-success-600',
  warning: 'text-warning-600',
  error: 'text-error-600',
  info: 'text-info-600',
};

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
  (
    {
      className,
      value = 0,
      size = 40,
      strokeWidth = 4,
      variant = 'default',
      showLabel = false,
      indeterminate = false,
      ...props
    },
    ref
  ) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const percentage = Math.min(Math.max(value, 0), 100);
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('relative inline-flex', className)}
        style={{ width: size, height: size }}
        {...props}
      >
        <svg
          className={cn(
            indeterminate && 'animate-spin',
            circularColors[variant]
          )}
          width={size}
          height={size}
        >
          {/* Background circle */}
          <circle
            className="text-gray-200"
            strokeWidth={strokeWidth}
            stroke="currentColor"
            fill="none"
            cx={size / 2}
            cy={size / 2}
            r={radius}
          />
          {/* Progress circle */}
          <circle
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? circumference * 0.75 : offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="none"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: '50% 50%',
              transition: indeterminate ? 'none' : 'stroke-dashoffset 0.3s ease',
            }}
          />
        </svg>

        {showLabel && !indeterminate && (
          <span
            className="absolute inset-0 flex items-center justify-center text-xs font-medium"
            style={{ fontSize: size * 0.25 }}
          >
            {Math.round(percentage)}%
          </span>
        )}
      </div>
    );
  }
);

CircularProgress.displayName = 'CircularProgress';
