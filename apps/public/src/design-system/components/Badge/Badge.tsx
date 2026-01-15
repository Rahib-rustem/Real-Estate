import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Badge Component
 *
 * A small label component for displaying status, counts, or categories.
 * Supports multiple variants, sizes, and custom icons.
 *
 * @example
 * // Basic badge
 * <Badge variant="primary">New</Badge>
 *
 * @example
 * // Badge with icon
 * <Badge variant="success" icon={<CheckIcon />}>Verified</Badge>
 *
 * @example
 * // Promotion badge
 * <Badge variant="vip" icon={<CrownIcon />}>VIP</Badge>
 */

const badgeVariants = cva(
  [
    'inline-flex items-center',
    'font-medium',
    'transition-colors duration-200',
    'whitespace-nowrap',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-gray-100 text-gray-700',
          'hover:bg-gray-200',
        ],
        primary: [
          'bg-primary-100 text-primary-700',
          'hover:bg-primary-200',
        ],
        success: [
          'bg-success-100 text-success-700',
          'hover:bg-success-200',
        ],
        error: [
          'bg-error-100 text-error-700',
          'hover:bg-error-200',
        ],
        warning: [
          'bg-warning-100 text-warning-700',
          'hover:bg-warning-200',
        ],
        info: [
          'bg-info-100 text-info-700',
          'hover:bg-info-200',
        ],
        // Promotion variants
        vip: [
          'bg-gradient-vip text-white',
          'shadow-vip',
          'font-semibold',
        ],
        premium: [
          'bg-gradient-premium text-white',
          'shadow-premium',
          'font-semibold',
        ],
        marked: [
          'bg-gradient-marked text-white',
          'shadow-marked',
          'font-semibold',
        ],
      },
      size: {
        sm: 'px-2 py-0.5 text-xs rounded gap-1',
        md: 'px-2.5 py-1 text-sm rounded-md gap-1.5',
        lg: 'px-3 py-1.5 text-base rounded-md gap-2',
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
        className: 'border-gray-300 text-gray-700 hover:bg-gray-50',
      },
      {
        variant: 'primary',
        outlined: true,
        className: 'border-primary-300 text-primary-700 hover:bg-primary-50',
      },
      {
        variant: 'success',
        outlined: true,
        className: 'border-success-300 text-success-700 hover:bg-success-50',
      },
      {
        variant: 'error',
        outlined: true,
        className: 'border-error-300 text-error-700 hover:bg-error-50',
      },
      {
        variant: 'warning',
        outlined: true,
        className: 'border-warning-300 text-warning-700 hover:bg-warning-50',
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
  /**
   * Icon to display before the text
   */
  icon?: React.ReactNode;

  /**
   * Icon to display after the text
   */
  endIcon?: React.ReactNode;

  /**
   * Whether the badge can be dismissed (shows close button)
   */
  dismissible?: boolean;

  /**
   * Callback when dismiss button is clicked
   */
  onDismiss?: () => void;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      variant,
      size,
      outlined,
      icon,
      endIcon,
      dismissible,
      onDismiss,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, size, outlined }), className)}
        {...props}
      >
        {icon && <span className="inline-flex shrink-0">{icon}</span>}
        {children && <span>{children}</span>}
        {endIcon && <span className="inline-flex shrink-0">{endIcon}</span>}
        {dismissible && (
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex shrink-0 ml-1 hover:opacity-70 transition-opacity focus:outline-none"
            aria-label="Dismiss"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </span>
    );
  }
);

Badge.displayName = 'Badge';
