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
    'relative h-5 w-5 rounded border-2 transition-all duration-200',
    'cursor-pointer appearance-none',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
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

  /**
   * Stops click bubbling from the control (e.g. when nested inside a parent button that also toggles state). Pair with onChange that applies the same toggle as the parent.
   */
  suppressParentClick?: boolean;
}

/**
 * Checkmark icon for checked state
 */
const CheckIcon = () => (
  <svg
    className="pointer-events-none absolute inset-0 z-[1] h-full w-full p-0.5"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden
  >
    <polyline
      points="20 6 9 17 4 12"
      stroke="#ffffff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IndeterminateIcon = () => (
  <svg
    className="pointer-events-none absolute inset-0 z-[1] h-full w-full p-0.5"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden
  >
    <line
      x1="5"
      y1="12"
      x2="19"
      y2="12"
      stroke="#ffffff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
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
      suppressParentClick = false,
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

    const isChecked = Boolean(checked) && !indeterminate;
    const isIndeterminate = Boolean(indeterminate);

    return (
      <span
        className={cn(
          'inline-flex items-center gap-3',
          label || description ? 'min-w-0 max-w-full flex-1' : 'shrink-0',
          containerClassName,
        )}
        onClick={suppressParentClick ? (e) => e.stopPropagation() : undefined}
      >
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
          data-state={isIndeterminate ? 'indeterminate' : isChecked ? 'checked' : 'unchecked'}
          className={cn(
            checkboxVariants({ variant: currentVariant }),
            'relative inline-flex h-5 w-5 shrink-0 cursor-pointer select-none items-center justify-center',
            'focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2',
            'data-[state=checked]:border-primary-600 data-[state=checked]:bg-primary-600',
            'data-[state=indeterminate]:border-primary-600 data-[state=indeterminate]:bg-primary-600',
            'data-[state=unchecked]:bg-white',
            disabled && 'cursor-not-allowed opacity-50',
            className,
          )}
        >
          {/* Checkmark or Indeterminate Icon */}
          {isIndeterminate ? (
            <div className="absolute inset-0 z-[1] flex items-center justify-center">
              <IndeterminateIcon />
            </div>
          ) : (
            isChecked && (
              <div className="absolute inset-0 z-[1] flex items-center justify-center">
                <CheckIcon />
              </div>
            )
          )}
        </label>

        {/* Label and Description */}
        {(label || description) && (
          <span className="min-w-0 flex-1 text-left">
            {label && (
              <label
                htmlFor={checkboxId}
                className={cn(
                  'block cursor-pointer select-none text-sm font-medium leading-snug',
                  disabled ? 'cursor-not-allowed text-gray-400' : 'text-gray-900',
                  hasError && 'text-error-900',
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
                className={cn('mt-0.5 flex items-center gap-1 text-sm text-error-600')}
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
          </span>
        )}
      </span>
    );
  }
);

Checkbox.displayName = 'Checkbox';
