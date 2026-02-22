import { forwardRef, ButtonHTMLAttributes } from 'react';
import Link from 'next/link';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Button Component
 *
 * A fully accessible, responsive button component with multiple variants and sizes.
 * Supports loading states, icons, and follows WCAG 2.1 AA guidelines.
 * Use Button for ALL clickable actions - never use raw <button> or styled <Link>.
 *
 * @example
 * // Primary button
 * <Button variant="primary" size="md">Submit</Button>
 *
 * @example
 * // Button as link (navigation)
 * <Button href="/create" variant="success" leftIcon={<PlusIcon />}>Yeni elan</Button>
 *
 * @example
 * // Button with loading state
 * <Button variant="primary" isLoading>Saving...</Button>
 *
 * @example
 * // Icon-only button (ghost)
 * <Button variant="ghost" size="md" aria-label="Favorites">
 *   <HeartIcon />
 * </Button>
 */

export const buttonVariants = cva(
  // Base styles applied to all buttons
  [
    'inline-flex items-center justify-center',
    'font-medium transition-all duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
    'disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed',
    'select-none',
  ],
  {
    variants: {
      variant: {
        primary: [
          'bg-primary-600 text-white',
          'hover:bg-primary-700 active:bg-primary-800',
          'focus-visible:ring-primary-500',
          'shadow-sm hover:shadow-md',
        ],
        secondary: [
          'bg-gray-100 text-gray-900',
          'hover:bg-gray-200 active:bg-gray-300',
          'focus-visible:ring-gray-500',
          'shadow-sm hover:shadow-md',
        ],
        outline: [
          'border-2 border-gray-300 bg-white text-gray-700',
          'hover:bg-gray-50 hover:border-gray-400',
          'active:bg-gray-100',
          'focus-visible:ring-gray-500',
        ],
        ghost: [
          'bg-transparent text-gray-700',
          'hover:bg-gray-100 active:bg-gray-200',
          'focus-visible:ring-gray-500',
        ],
        link: [
          'bg-transparent text-primary-600',
          'underline-offset-4 hover:underline',
          'focus-visible:ring-primary-500',
          'px-0',
        ],
        danger: [
          'bg-error-600 text-white',
          'hover:bg-error-700 active:bg-error-800',
          'focus-visible:ring-error-500',
          'shadow-sm hover:shadow-md',
        ],
        success: [
          'bg-success-600 text-white',
          'hover:bg-success-700 active:bg-success-800',
          'focus-visible:ring-success-500',
          'shadow-sm hover:shadow-md',
        ],
      },
      size: {
        sm: 'h-8 px-3 text-sm rounded-md gap-1.5',
        md: 'h-10 px-4 text-base rounded-md gap-2',
        lg: 'h-12 px-6 text-lg rounded-lg gap-2',
        xl: 'h-14 px-8 text-xl rounded-lg gap-2.5',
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
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'href'>,
    VariantProps<typeof buttonVariants> {
  /**
   * When provided, renders as Next.js Link instead of button (for navigation).
   */
  href?: string;

  /**
   * Shows loading spinner and disables the button
   */
  isLoading?: boolean;

  /**
   * Icon to display on the left side
   */
  leftIcon?: React.ReactNode;

  /**
   * Icon to display on the right side
   */
  rightIcon?: React.ReactNode;

  /**
   * Accessible label for screen readers (use when button has only an icon)
   */
  'aria-label'?: string;
}

/**
 * Loading spinner component
 */
const LoadingSpinner = ({ className }: { className?: string }) => (
  <svg
    className={cn('animate-spin', className)}
    width="16"
    height="16"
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

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = 'button',
      href,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;
    const classes = cn(buttonVariants({ variant, size, fullWidth }), className);

    // Render as Link when href is provided (navigation)
    if (href && !isLoading) {
      return (
        <Link
          href={href}
          className={cn(classes, isDisabled && 'pointer-events-none opacity-50')}
          aria-disabled={isDisabled}
          ref={ref as React.Ref<HTMLAnchorElement>}
          {...(props as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
          {children && <span>{children}</span>}
          {rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
        </Link>
      );
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        className={classes}
        disabled={isDisabled}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading && <LoadingSpinner />}
        {!isLoading && leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
