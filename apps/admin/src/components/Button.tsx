import React from 'react';

export type ButtonVariant = 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
  disabledReason?: string;
  ariaLabel?: string;
  children?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg shadow-indigo-500/30 hover:shadow-xl',
  success: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg shadow-green-500/30 hover:shadow-xl',
  danger: 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg shadow-red-500/30 hover:shadow-xl',
  secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 shadow-sm',
  ghost: 'bg-transparent text-gray-700 hover:bg-gray-100',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm h-8',
  md: 'px-4 py-2.5 text-base h-10',
  lg: 'px-6 py-3 text-lg h-12',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  isLoading = false,
  disabledReason,
  ariaLabel,
  children,
  className = '',
  disabled,
  ...props
}, ref) {
  const baseStyles = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2';
  const focusRingStyles = {
    primary: 'focus:ring-indigo-500',
    success: 'focus:ring-green-500',
    danger: 'focus:ring-red-500',
    secondary: 'focus:ring-gray-500',
    ghost: 'focus:ring-gray-500',
  };
  const combinedStyles = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${focusRingStyles[variant]} ${className}`;

  const spinner = (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  // If only icon is provided (no children), make it icon-only button
  const isIconOnly = !children && icon;
  const resolvedTitle = disabled && disabledReason ? disabledReason : props.title;

  return (
    <button
      className={combinedStyles}
      disabled={disabled || isLoading}
      title={resolvedTitle}
      aria-label={ariaLabel}
      ref={ref}
      {...props}
    >
      {isLoading ? (
        <>
          {spinner}
          {children && <span>Loading...</span>}
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && <span className="flex-shrink-0">{icon}</span>}
          {children && <span>{children}</span>}
          {icon && iconPosition === 'right' && <span className="flex-shrink-0">{icon}</span>}
        </>
      )}
    </button>
  );
});
