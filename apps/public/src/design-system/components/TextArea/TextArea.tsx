import { forwardRef, TextareaHTMLAttributes, useState, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * TextArea Component
 *
 * A multiline text input with character count and auto-resize support.
 *
 * @example
 * // Basic textarea
 * <TextArea label="Description" placeholder="Enter description..." />
 *
 * @example
 * // With character count
 * <TextArea label="Bio" maxLength={500} showCount />
 *
 * @example
 * // Auto-resize
 * <TextArea label="Notes" autoResize minRows={3} maxRows={10} />
 */

const textareaVariants = cva(
  [
    'w-full rounded-lg border bg-white px-4 py-3',
    'text-gray-900 placeholder:text-gray-400',
    'transition-colors duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500',
    'resize-none',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300',
          'hover:border-gray-400',
          'focus:border-primary-500 focus:ring-primary-500/20',
        ],
        error: [
          'border-error-500',
          'focus:border-error-500 focus:ring-error-500/20',
        ],
        success: [
          'border-success-500',
          'focus:border-success-500 focus:ring-success-500/20',
        ],
      },
      size: {
        sm: 'text-sm py-2',
        md: 'text-base py-3',
        lg: 'text-lg py-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'>,
    VariantProps<typeof textareaVariants> {
  /**
   * Label text
   */
  label?: string;

  /**
   * Helper text below input
   */
  helperText?: string;

  /**
   * Error message
   */
  error?: string;

  /**
   * Show character count
   */
  showCount?: boolean;

  /**
   * Auto-resize based on content
   */
  autoResize?: boolean;

  /**
   * Minimum rows (for autoResize)
   * @default 3
   */
  minRows?: number;

  /**
   * Maximum rows (for autoResize)
   * @default 10
   */
  maxRows?: number;

  /**
   * Required indicator
   */
  required?: boolean;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      className,
      variant,
      size,
      label,
      helperText,
      error,
      showCount = false,
      autoResize = false,
      minRows = 3,
      maxRows = 10,
      maxLength,
      required,
      id,
      value,
      defaultValue,
      onChange,
      rows = 3,
      ...props
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState(defaultValue || '');
    const currentValue = value !== undefined ? value : internalValue;
    const charCount = String(currentValue).length;

    const generatedId = useId();
    const textareaId = id || `textarea-${generatedId}`;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInternalValue(e.target.value);
      onChange?.(e);

      if (autoResize) {
        const textarea = e.target;
        textarea.style.height = 'auto';
        const lineHeight = parseInt(getComputedStyle(textarea).lineHeight);
        const minHeight = lineHeight * minRows;
        const maxHeight = lineHeight * maxRows;
        const scrollHeight = textarea.scrollHeight;
        textarea.style.height = `${Math.min(Math.max(scrollHeight, minHeight), maxHeight)}px`;
      }
    };

    const computedVariant = error ? 'error' : variant;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-gray-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-500 ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            maxLength={maxLength}
            rows={autoResize ? minRows : rows}
            className={textareaVariants({ variant: computedVariant, size })}
            aria-invalid={!!error}
            aria-describedby={
              error
                ? `${textareaId}-error`
                : helperText
                ? `${textareaId}-helper`
                : undefined
            }
            {...props}
          />
        </div>

        <div className="flex items-center justify-between mt-1.5">
          <div>
            {error && (
              <p
                id={`${textareaId}-error`}
                className="text-sm text-error-600"
                role="alert"
              >
                {error}
              </p>
            )}
            {!error && helperText && (
              <p id={`${textareaId}-helper`} className="text-sm text-gray-500">
                {helperText}
              </p>
            )}
          </div>

          {showCount && (
            <p
              className={cn(
                'text-sm',
                maxLength && charCount >= maxLength
                  ? 'text-error-600'
                  : 'text-gray-500'
              )}
            >
              {charCount}
              {maxLength && ` / ${maxLength}`}
            </p>
          )}
        </div>
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';
