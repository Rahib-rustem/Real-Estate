import { forwardRef, SelectHTMLAttributes, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Select Component
 *
 * A fully accessible, responsive select/dropdown component with validation states.
 * Supports custom styling and follows WCAG 2.1 AA guidelines.
 *
 * @example
 * // Basic select
 * <Select label="Country" options={[
 *   { value: 'az', label: 'Azerbaijan' },
 *   { value: 'tr', label: 'Turkey' }
 * ]} />
 *
 * @example
 * // Select with error
 * <Select label="City" error="City is required" options={cities} />
 */

const selectVariants = cva(
  [
    'w-full rounded-lg border bg-white',
    'px-4 py-3',
    'text-body-md text-gray-900',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500',
    'cursor-pointer',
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
        ],
        success: [
          'border-success-500',
          'focus:border-success-500 focus:ring-success-500',
        ],
      },
      size: {
        sm: 'h-9 text-sm px-3',
        md: 'h-11 text-base px-4',
        lg: 'h-13 text-lg px-5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>,
    VariantProps<typeof selectVariants> {
  /**
   * Label text displayed above select
   */
  label?: string;

  /**
   * Error message to display
   */
  error?: string;

  /**
   * Helper text displayed below select (not shown if error exists)
   */
  helperText?: string;

  /**
   * Array of options for the select dropdown
   */
  options: SelectOption[];

  /**
   * Placeholder text (shown as first disabled option)
   */
  placeholder?: string;

  /**
   * Custom container className
   */
  containerClassName?: string;

  /**
   * Whether the select is required (adds * to label)
   */
  required?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      containerClassName,
      variant,
      size,
      label,
      error,
      helperText,
      options,
      placeholder,
      id,
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || `select-${generatedId}`;
    const hasError = !!error;
    const currentVariant = hasError ? 'error' : variant;

    return (
      <div className={cn('w-full', containerClassName)}>
        {/* Label */}
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-gray-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-500 ml-1">*</span>}
          </label>
        )}

        {/* Select Container - native arrow only, no custom overlay */}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            className={cn(
              selectVariants({ variant: currentVariant, size }),
              className
            )}
            aria-invalid={hasError}
            aria-describedby={
              hasError
                ? `${selectId}-error`
                : helperText
                ? `${selectId}-helper`
                : undefined
            }
            aria-required={required}
            {...props}
          >
            {/* Placeholder Option */}
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}

            {/* Options */}
            {options.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Error Message */}
        {error && (
          <p
            id={`${selectId}-error`}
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
          <p id={`${selectId}-helper`} className="mt-1.5 text-sm text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
