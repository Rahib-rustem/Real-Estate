import { forwardRef, InputHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Switch Component
 *
 * A toggle switch for binary choices.
 *
 * @example
 * // Basic switch
 * <Switch checked={isEnabled} onChange={setIsEnabled} />
 *
 * @example
 * // With label
 * <Switch label="Enable notifications" checked={notifications} onChange={setNotifications} />
 */

const switchTrackVariants = cva(
  [
    'relative inline-flex shrink-0 cursor-pointer rounded-full',
    'transition-colors duration-200 ease-in-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ],
  {
    variants: {
      size: {
        sm: 'h-5 w-9',
        md: 'h-6 w-11',
        lg: 'h-7 w-14',
      },
      checked: {
        true: 'bg-primary-600',
        false: 'bg-gray-200',
      },
    },
    defaultVariants: {
      size: 'md',
      checked: false,
    },
  }
);

const switchThumbVariants = cva(
  [
    'pointer-events-none inline-block rounded-full bg-white shadow-lg',
    'ring-0 transition-transform duration-200 ease-in-out',
  ],
  {
    variants: {
      size: {
        sm: 'h-4 w-4',
        md: 'h-5 w-5',
        lg: 'h-6 w-6',
      },
      checked: {
        true: '',
        false: 'translate-x-0.5',
      },
    },
    compoundVariants: [
      { size: 'sm', checked: true, className: 'translate-x-4' },
      { size: 'md', checked: true, className: 'translate-x-5' },
      { size: 'lg', checked: true, className: 'translate-x-7' },
    ],
    defaultVariants: {
      size: 'md',
      checked: false,
    },
  }
);

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'>,
    VariantProps<typeof switchTrackVariants> {
  /**
   * Whether switch is checked
   */
  checked?: boolean;

  /**
   * Default checked state (uncontrolled)
   */
  defaultChecked?: boolean;

  /**
   * Callback when value changes
   */
  onChange?: (checked: boolean) => void;

  /**
   * Label text
   */
  label?: string;

  /**
   * Helper text below the switch
   */
  helperText?: string;

  /**
   * Show loading state
   */
  isLoading?: boolean;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      className,
      size = 'md',
      checked,
      defaultChecked,
      onChange,
      disabled,
      label,
      helperText,
      isLoading = false,
      id,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;
    const switchId = id || `switch-${Math.random().toString(36).slice(2, 9)}`;
    const isChecked = checked ?? defaultChecked ?? false;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e.target.checked);
    };

    return (
      <label
        className={cn(
          'inline-flex items-start gap-3',
          isDisabled && 'cursor-not-allowed opacity-50',
          className
        )}
      >
        <span className="relative inline-flex items-center">
          <input
            ref={ref}
            type="checkbox"
            role="switch"
            id={switchId}
            className="sr-only"
            checked={checked}
            defaultChecked={defaultChecked}
            onChange={handleChange}
            disabled={isDisabled}
            aria-checked={checked}
            {...props}
          />
          <span
            className={switchTrackVariants({ size, checked: isChecked })}
            aria-hidden="true"
          >
            <span className={cn(
              switchThumbVariants({ size, checked: isChecked }),
              'flex items-center justify-center'
            )}>
              {isLoading && (
                <svg
                  className="animate-spin h-3 w-3 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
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
              )}
            </span>
          </span>
        </span>

        {(label || helperText) && (
          <span className="flex flex-col">
            {label && (
              <span className="text-sm font-medium text-gray-900">
                {label}
              </span>
            )}
            {helperText && (
              <span className="text-sm text-gray-500">{helperText}</span>
            )}
          </span>
        )}
      </label>
    );
  }
);

Switch.displayName = 'Switch';
