import { forwardRef, InputHTMLAttributes, useState, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Input Component
 *
 * A fully accessible, responsive input component with validation states.
 * Supports various types, icons, and follows WCAG 2.1 AA guidelines.
 *
 * @example
 * // Basic input
 * <Input label="Email" type="email" placeholder="Enter your email" />
 *
 * @example
 * // Input with error
 * <Input label="Password" type="password" error="Password is required" />
 *
 * @example
 * // Input with icon
 * <Input label="Search" leftElement={<SearchIcon />} />
 */

const inputVariants = cva(
  [
    'w-full rounded-lg border bg-white',
    'px-4 py-3',
    'text-body-md text-gray-900 placeholder:text-gray-400',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300',
          'hover:border-gray-400',
          'focus:border-primary-500 focus:ring-primary-500',
        ],
        error: [
          'border-error-500',
          'focus:border-error-500 focus:ring-error-500',
          'text-error-900',
        ],
        success: [
          'border-success-500',
          'focus:border-success-500 focus:ring-success-500',
        ],
      },
      size: {
        sm: 'h-9 text-sm px-3 py-2',
        md: 'h-11 text-base px-4 py-3',
        lg: 'h-13 text-lg px-5 py-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  /**
   * Label text displayed above input
   */
  label?: string;

  /**
   * Error message to display
   */
  error?: string;

  /**
   * Helper text displayed below input (not shown if error exists)
   */
  helperText?: string;

  /**
   * Element to display on the left side (icon, text, etc.)
   */
  leftElement?: React.ReactNode;

  /**
   * Element to display on the right side (icon, text, etc.)
   */
  rightElement?: React.ReactNode;

  /**
   * Custom container className
   */
  containerClassName?: string;

  /**
   * Whether the input is required (adds * to label)
   */
  required?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      variant,
      size,
      label,
      error,
      helperText,
      leftElement,
      rightElement,
      id,
      required,
      type = 'text',
      disabled,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = useId();
    const inputId = id || `input-${generatedId}`;
    const hasError = !!error;
    const currentVariant = hasError ? 'error' : variant;

    // Password visibility toggle
    const isPasswordType = type === 'password';
    const inputType = isPasswordType && showPassword ? 'text' : type;

    // Eye icon for password visibility toggle
    const PasswordToggleIcon = showPassword ? (
      // Eye slash icon (hide password)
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
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ) : (
      // Eye icon (show password)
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
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );

    return (
      <div className={cn('w-full', containerClassName)}>
        {/* Label */}
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-500 ml-1">*</span>}
          </label>
        )}

        {/* Input Container */}
        <div className="relative">
          {/* Left Element */}
          {leftElement && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              {leftElement}
            </div>
          )}

          {/* Input */}
          <input
            ref={ref}
            id={inputId}
            type={inputType}
            disabled={disabled}
            className={cn(
              inputVariants({ variant: currentVariant, size }),
              leftElement && 'pl-10',
              (rightElement || isPasswordType) && 'pr-10',
              className
            )}
            aria-invalid={hasError}
            aria-describedby={
              hasError
                ? `${inputId}-error`
                : helperText
                ? `${inputId}-helper`
                : undefined
            }
            aria-required={required}
            {...props}
          />

          {/* Right Element or Password Toggle */}
          {(rightElement || isPasswordType) && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center">
              {isPasswordType ? (
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none focus:text-gray-600 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={disabled}
                >
                  {PasswordToggleIcon}
                </button>
              ) : (
                <div className="text-gray-600 pointer-events-none select-none">{rightElement}</div>
              )}
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <p
            id={`${inputId}-error`}
            className="mt-1.5 text-sm text-error-600 flex items-center gap-1"
            role="alert"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="shrink-0"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {error}
          </p>
        )}

        {/* Helper Text */}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
