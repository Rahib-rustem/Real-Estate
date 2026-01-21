import { forwardRef, InputHTMLAttributes, useEffect, useRef, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Checkbox Component
 *
 * A fully accessible, responsive checkbox component with custom styling.
 * Follows WCAG 2.1 AA guidelines for accessibility.
 *
 * @example
 * // Basic checkbox
 * <Checkbox label="I agree to terms and conditions" />
 *
 * @example
 * // Checkbox with error
 * <Checkbox label="Required field" error="This field is required" />
 *
 * @example
 * // Checkbox with description
 * <Checkbox
 *   label="Email notifications"
 *   description="Receive updates about new listings"
 * />
 */

const checkboxVariants = cva(
  [
    'h-5 w-5 rounded border-2 transition-all duration-200',
    'cursor-pointer appearance-none',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
    'relative bg-white',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300',
          'hover:border-gray-400',
          'focus:ring-primary-500',
        ],
        error: [
          'border-error-500',
          'focus:ring-error-500',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    VariantProps<typeof checkboxVariants> {
  /**
   * Label text displayed next to checkbox
   */
  label?: string;

  /**
   * Description text displayed below label
   */
  description?: string;

  /**
   * Error message to display
   */
  error?: string;

  /**
   * Custom container className
   */
  containerClassName?: string;

  /**
   * Indeterminate state (partially selected)
   */
  indeterminate?: boolean;
}

/**
 * Checkmark icon for checked state
 */
const CheckIcon = () => (
  <svg
    className="absolute inset-0 w-full h-full text-white p-0.5 pointer-events-none"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IndeterminateIcon = () => (
  <svg
    className="absolute inset-0 w-full h-full text-white p-0.5 pointer-events-none"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      className,
      containerClassName,
      variant,
      label,
      description,
      error,
      id,
      disabled,
      indeterminate,
      checked,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLInputElement | null>(null);
    const generatedId = useId();
    const checkboxId = id || `checkbox-${generatedId}`;
    const hasError = !!error;
    const currentVariant = hasError ? 'error' : variant;

    // Handle indeterminate state
    useEffect(() => {
      const checkbox = internalRef.current;
      if (checkbox) {
        checkbox.indeterminate = indeterminate || false;
      }
    }, [indeterminate]);

    // Merge refs
    const setRefs = (element: HTMLInputElement | null) => {
      (internalRef as React.MutableRefObject<HTMLInputElement | null>).current = element;
      if (typeof ref === 'function') {
        ref(element);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLInputElement | null>).current = element;
      }
    };

    return (
      <div className={cn('flex items-center gap-3', containerClassName)}>
        {/* Hidden native checkbox for accessibility - completely hidden */}
        <input
          ref={setRefs}
          type="checkbox"
          id={checkboxId}
          disabled={disabled}
          checked={checked}
          className="sr-only"
          style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', borderWidth: 0 }}
          aria-invalid={hasError}
          aria-describedby={
            hasError
              ? `${checkboxId}-error`
              : description
              ? `${checkboxId}-description`
              : undefined
          }
          {...props}
        />
        
        {/* Custom Checkbox Visual */}
        <label
          htmlFor={checkboxId}
          className={cn(
            'relative inline-flex items-center justify-center shrink-0',
            'h-5 w-5 rounded border-2 transition-all duration-200',
            'cursor-pointer select-none',
            'focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2',
            disabled && 'cursor-not-allowed opacity-50',
            hasError 
              ? 'border-error-500 focus-within:ring-error-500' 
              : 'border-gray-300 hover:border-gray-400 focus-within:ring-primary-500',
            checked && !indeterminate && 'bg-blue-600 border-blue-600',
            indeterminate && 'bg-blue-600 border-blue-600',
            !checked && !indeterminate && 'bg-white',
            className
          )}
        >
          {/* Checkmark or Indeterminate Icon */}
          {indeterminate ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <IndeterminateIcon />
            </div>
          ) : (
            checked && (
              <div className="absolute inset-0 flex items-center justify-center">
                <CheckIcon />
              </div>
            )
          )}
        </label>

        {/* Label and Description */}
        {(label || description) && (
          <div className="flex-1">
            {label && (
              <label
                htmlFor={checkboxId}
                className={cn(
                  'text-sm font-medium cursor-pointer select-none block',
                  disabled ? 'text-gray-400 cursor-not-allowed' : 'text-gray-900',
                  hasError && 'text-error-900'
                )}
              >
                {label}
              </label>
            )}

            {description && !error && (
              <p
                id={`${checkboxId}-description`}
                className={cn(
                  'text-sm',
                  disabled ? 'text-gray-400' : 'text-gray-500',
                  label && 'mt-0.5'
                )}
              >
                {description}
              </p>
            )}

            {error && (
              <p
                id={`${checkboxId}-error`}
                className={cn('text-sm text-error-600 flex items-center gap-1', label && 'mt-0.5')}
                role="alert"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="shrink-0"
                >
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';
