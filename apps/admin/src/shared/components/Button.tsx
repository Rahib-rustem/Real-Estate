import React, { useState, useMemo, useCallback } from 'react';
import { Tooltip } from './Tooltip';
import { cn } from '@/shared/utils/className';

export type ButtonVariant = 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

// Tailwind breakpoints - sm breakpoint is 640px
const SM_BREAKPOINT = 640;

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
  disabledReason?: string;
  ariaLabel?: string;
  loadingText?: string;
  children?: React.ReactNode;
  /** Show only icon, hide text. Requires icon prop. */
  iconOnly?: boolean;
  /** Tooltip text shown on hover/focus when iconOnly is true */
  tooltip?: string;
  /** Hide text on small screens, show icon only. Text shows on larger screens. */
  responsive?: boolean;
  /** Make button full width */
  fullWidth?: boolean;
  /** Disable default sizing (padding, height, min-width) - useful when you want full control via className */
  noDefaultSize?: boolean;
  /** Disable default variant styles (background, border, text color) - useful when you want full control via className */
  noDefaultVariant?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/30 hover:shadow-xl border border-indigo-500/20',
  success: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg shadow-green-500/30 hover:shadow-xl border border-green-500/30',
  danger: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg shadow-red-500/30 hover:shadow-xl border border-red-500/30',
  secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 shadow-sm border border-gray-300',
  ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 border border-gray-300 hover:border-gray-400',
};

const sizeStyles: Record<ButtonSize, string> = {
  xs: 'px-2 py-2 text-xs h-8 min-w-[32px]',
  sm: 'px-3 py-1.5 text-sm h-9 min-w-[36px]',
  md: 'px-4 py-2.5 text-base h-10 min-w-[40px]',
  lg: 'px-6 py-3 text-lg h-12 min-w-[48px]',
};

// Icon-only specific styles (square buttons with proper touch target)
const iconOnlySizeStyles: Record<ButtonSize, string> = {
  xs: 'p-2 h-8 w-8 min-h-[32px] min-w-[32px]',
  sm: 'p-2.5 h-9 w-9 min-h-[36px] min-w-[36px]',
  md: 'p-3 h-11 w-11 min-h-[44px] min-w-[44px]', // 44px minimum for accessibility
  lg: 'p-3.5 h-12 w-12 min-h-[48px] min-w-[48px]',
};

export const Button = React.memo(React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  isLoading = false,
  disabledReason,
  ariaLabel,
  loadingText,
  children,
  className,
  disabled,
  iconOnly = false,
  tooltip,
  responsive = false,
  fullWidth = false,
  noDefaultSize = false,
  noDefaultVariant = false,
  ...props
}, ref) {
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  // Check screen size for responsive mode
  const checkScreenSize = useCallback(() => {
    setIsSmallScreen(window.innerWidth < SM_BREAKPOINT);
  }, []);

  React.useEffect(() => {
    if (!responsive) return;

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, [responsive, checkScreenSize]);

  // Determine if we should show icon only
  const showIconOnly = useMemo(() => iconOnly || (responsive && isSmallScreen), [iconOnly, responsive, isSmallScreen]);
  
  // Ensure icon is provided when iconOnly is true (dev-only warning)
  if (process.env.NODE_ENV !== 'production' && iconOnly && !icon) {
    console.warn('Button: iconOnly prop requires an icon prop');
  }

  // Auto-generate aria-label for icon-only buttons
  const effectiveAriaLabel = useMemo(() => {
    if (iconOnly || (responsive && isSmallScreen && !children)) {
      return ariaLabel || tooltip || (typeof children === 'string' ? children : undefined) || 'Button';
    }
    return ariaLabel;
  }, [iconOnly, responsive, isSmallScreen, children, ariaLabel, tooltip]);

  // Base styles - minimal required for button functionality
  // These can be overridden via className if needed
  const baseStyles = 'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:border-opacity-30 active:scale-95 focus:outline-none';

  // Use icon-only styles when showing icon only
  const sizeStyle = useMemo(() => {
    if (noDefaultSize) return '';
    return showIconOnly ? iconOnlySizeStyles[size] : sizeStyles[size];
  }, [noDefaultSize, showIconOnly, size]);

  const variantStyle = useMemo(() => {
    return noDefaultVariant ? '' : variantStyles[variant];
  }, [noDefaultVariant, variant]);
  
  // Combine styles using cn utility for proper merging
  const combinedStyles = useMemo(() => {
    return cn(
      baseStyles,
      variantStyle,
      sizeStyle,
      fullWidth && 'w-full',
      className
    );
  }, [baseStyles, variantStyle, sizeStyle, fullWidth, className]);

  const spinner = useMemo(() => (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  ), []);

  const resolvedTitle = useMemo(() => {
    if (disabled && disabledReason) return disabledReason;
    if (showIconOnly && tooltip) return tooltip;
    return props.title;
  }, [disabled, disabledReason, showIconOnly, tooltip, props.title]);

  const isDisabled = disabled || isLoading;

  const buttonContent = (
    <button
      className={combinedStyles}
      disabled={isDisabled}
      title={resolvedTitle}
      aria-label={effectiveAriaLabel}
      aria-busy={isLoading}
      ref={ref}
      {...props}
    >
      {isLoading ? (
        <>
          {spinner}
          {!showIconOnly && children && <span>{loadingText || children}</span>}
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && <span className="flex-shrink-0" aria-hidden="true">{icon}</span>}
          {!showIconOnly && children && <span className={responsive ? 'hidden sm:inline' : ''}>{children}</span>}
          {icon && iconPosition === 'right' && <span className="flex-shrink-0" aria-hidden="true">{icon}</span>}
        </>
      )}
    </button>
  );

  // Wrap with tooltip if icon-only and tooltip is provided
  if (showIconOnly && tooltip) {
    return (
      <Tooltip content={tooltip} disabled={isDisabled}>
        {buttonContent}
      </Tooltip>
    );
  }

  return buttonContent;
}));
