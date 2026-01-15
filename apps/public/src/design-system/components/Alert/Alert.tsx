import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Alert Component
 *
 * Display important messages and notifications to users.
 * Supports multiple variants and can be dismissible.
 *
 * @example
 * // Success alert
 * <Alert variant="success">Profile updated successfully!</Alert>
 *
 * @example
 * // Alert with title
 * <Alert variant="error" title="Error">
 *   Failed to save changes. Please try again.
 * </Alert>
 *
 * @example
 * // Dismissible alert
 * <Alert variant="info" dismissible onDismiss={() => console.log('dismissed')}>
 *   New features available!
 * </Alert>
 */

const alertVariants = cva(
  [
    'rounded-lg border p-4',
    'flex items-start gap-3',
  ],
  {
    variants: {
      variant: {
        success: [
          'bg-success-50 border-success-200',
          'text-success-900',
        ],
        error: [
          'bg-error-50 border-error-200',
          'text-error-900',
        ],
        warning: [
          'bg-warning-50 border-warning-200',
          'text-warning-900',
        ],
        info: [
          'bg-info-50 border-info-200',
          'text-info-900',
        ],
      },
    },
    defaultVariants: {
      variant: 'info',
    },
  }
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  /**
   * Alert title
   */
  title?: string;

  /**
   * Whether the alert can be dismissed
   */
  dismissible?: boolean;

  /**
   * Callback when dismiss button is clicked
   */
  onDismiss?: () => void;
}

/**
 * Alert icons based on variant
 */
const AlertIcon = ({ variant }: { variant: AlertProps['variant'] }) => {
  const iconColor = {
    success: 'text-success-600',
    error: 'text-error-600',
    warning: 'text-warning-600',
    info: 'text-info-600',
  }[variant || 'info'];

  const icons = {
    success: (
      // Check circle icon
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
    error: (
      // X circle icon
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </svg>
    ),
    warning: (
      // Alert triangle icon
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
    info: (
      // Info icon
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  };

  return (
    <div className={cn('shrink-0', iconColor)}>
      {icons[variant || 'info']}
    </div>
  );
};

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    {
      className,
      variant,
      title,
      dismissible,
      onDismiss,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(alertVariants({ variant }), className)}
        role="alert"
        {...props}
      >
        {/* Icon */}
        <AlertIcon variant={variant} />

        {/* Content */}
        <div className="flex-1 min-w-0">
          {title && (
            <h5 className="font-semibold text-sm mb-1">
              {title}
            </h5>
          )}
          {children && (
            <div className="text-sm">
              {children}
            </div>
          )}
        </div>

        {/* Dismiss Button */}
        {dismissible && (
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 opacity-70 hover:opacity-100 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 rounded-sm"
            aria-label="Dismiss alert"
          >
            <svg
              width="18"
              height="18"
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
      </div>
    );
  }
);

Alert.displayName = 'Alert';
