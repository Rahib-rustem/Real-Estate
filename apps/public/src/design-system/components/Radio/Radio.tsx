import { forwardRef, InputHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Radio Component
 *
 * A fully accessible, responsive radio button component with custom styling.
 * Follows WCAG 2.1 AA guidelines for accessibility.
 *
 * @example
 * // Basic radio group
 * <div>
 *   <Radio name="plan" value="basic" label="Basic Plan" />
 *   <Radio name="plan" value="pro" label="Pro Plan" />
 * </div>
 *
 * @example
 * // Radio with description
 * <Radio
 *   name="tier"
 *   value="premium"
 *   label="Premium"
 *   description="Best for growing businesses"
 * />
 */

const radioVariants = cva(
  [
    'h-5 w-5 rounded-full border-2 transition-all duration-200',
    'cursor-pointer',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300',
          'checked:bg-primary-600 checked:border-primary-600',
          'hover:border-gray-400',
          'focus:ring-primary-500',
        ],
        error: [
          'border-error-500',
          'checked:bg-error-600 checked:border-error-600',
          'focus:ring-error-500',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    VariantProps<typeof radioVariants> {
  /**
   * Label text displayed next to radio button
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
}

/**
 * Radio dot indicator for checked state
 */
const RadioDot = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
    <div className="w-2 h-2 rounded-full bg-white" />
  </div>
);

export const Radio = forwardRef<HTMLInputElement, RadioProps>(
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
      ...props
    },
    ref
  ) => {
    const radioId = id || `radio-${Math.random().toString(36).substr(2, 9)}`;
    const hasError = !!error;
    const currentVariant = hasError ? 'error' : variant;

    return (
      <div className={cn('flex items-start', containerClassName)}>
        {/* Radio Container */}
        <div className="relative flex items-center h-5 mt-0.5">
          <input
            ref={ref}
            type="radio"
            id={radioId}
            disabled={disabled}
            className={cn(
              radioVariants({ variant: currentVariant }),
              'peer',
              className
            )}
            aria-invalid={hasError}
            aria-describedby={
              hasError
                ? `${radioId}-error`
                : description
                ? `${radioId}-description`
                : undefined
            }
            {...props}
          />
          <div className="absolute inset-0 pointer-events-none hidden peer-checked:block">
            <RadioDot />
          </div>
        </div>

        {/* Label and Description */}
        {(label || description) && (
          <div className="ml-3 flex-1">
            {label && (
              <label
                htmlFor={radioId}
                className={cn(
                  'text-sm font-medium cursor-pointer select-none',
                  disabled ? 'text-gray-400 cursor-not-allowed' : 'text-gray-900',
                  hasError && 'text-error-900'
                )}
              >
                {label}
              </label>
            )}

            {description && !error && (
              <p
                id={`${radioId}-description`}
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
                id={`${radioId}-error`}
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

Radio.displayName = 'Radio';
