import { createContext, useContext, forwardRef, ReactNode, useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * CheckboxGroup Component
 *
 * A group of checkboxes with consistent styling and easy state management.
 *
 * @example
 * <CheckboxGroup value={selected} onChange={setSelected}>
 *   <CheckboxGroup.Option value="wifi" label="WiFi" />
 *   <CheckboxGroup.Option value="parking" label="Parking" />
 *   <CheckboxGroup.Option value="pool" label="Pool" />
 * </CheckboxGroup>
 */

type CheckboxGroupContextValue = {
  value: string[];
  onChange: (value: string[]) => void;
  disabled: boolean;
  variant: 'default' | 'cards' | 'chips';
};

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

const useCheckboxGroupContext = () => {
  const context = useContext(CheckboxGroupContext);
  if (!context) throw new Error('CheckboxGroup.Option must be used within CheckboxGroup');
  return context;
};

const checkboxGroupVariants = cva('', {
  variants: {
    orientation: {
      horizontal: 'flex flex-row flex-wrap',
      vertical: 'flex flex-col',
    },
    variant: {
      default: 'gap-3',
      cards: 'gap-4',
      chips: 'gap-2',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
    variant: 'default',
  },
});

const optionVariants = cva(
  [
    'cursor-pointer transition-all duration-200',
    'focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2',
  ],
  {
    variants: {
      variant: {
        default: 'flex items-start gap-3',
        cards: [
          'relative flex items-start gap-4 p-4 rounded-lg border-2',
          'hover:border-primary-300',
        ],
        chips: [
          'inline-flex items-center px-3 py-1.5 rounded-full border',
          'text-sm font-medium',
        ],
      },
      selected: {
        true: '',
        false: '',
      },
      disabled: {
        true: 'opacity-50 cursor-not-allowed',
        false: '',
      },
    },
    compoundVariants: [
      { variant: 'cards', selected: true, className: 'border-primary-600 bg-primary-50' },
      { variant: 'cards', selected: false, className: 'border-gray-200 bg-white' },
      { variant: 'chips', selected: true, className: 'border-primary-600 bg-primary-50 text-primary-700' },
      { variant: 'chips', selected: false, className: 'border-gray-300 bg-white text-gray-700 hover:border-gray-400' },
    ],
    defaultVariants: {
      variant: 'default',
      selected: false,
      disabled: false,
    },
  }
);

export interface CheckboxGroupProps extends VariantProps<typeof checkboxGroupVariants> {
  children: ReactNode;
  /** Selected values */
  value?: string[];
  /** Default values for uncontrolled */
  defaultValue?: string[];
  /** Change handler */
  onChange?: (value: string[]) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Label */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Required */
  required?: boolean;
  /** Min selections required */
  min?: number;
  /** Max selections allowed */
  max?: number;
  /** Custom className */
  className?: string;
}

export interface CheckboxOptionProps {
  /** Option value */
  value: string;
  /** Label text */
  label: string;
  /** Description text */
  description?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Custom className */
  className?: string;
  /** Icon */
  icon?: ReactNode;
}

// Checkmark icon
const CheckIcon = () => (
  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

export const CheckboxOption = forwardRef<HTMLInputElement, CheckboxOptionProps>(
  ({ value, label, description, disabled: optionDisabled, className, icon }, ref) => {
    const { value: selectedValues, onChange, disabled: groupDisabled, variant } = useCheckboxGroupContext();

    const isSelected = selectedValues.includes(value);
    const isDisabled = optionDisabled || groupDisabled;

    const handleChange = () => {
      if (isDisabled) return;

      if (isSelected) {
        onChange(selectedValues.filter((v) => v !== value));
      } else {
        onChange([...selectedValues, value]);
      }
    };

    if (variant === 'chips') {
      return (
        <label
          className={cn(
            optionVariants({ variant, selected: isSelected, disabled: isDisabled }),
            className
          )}
        >
          <input
            ref={ref}
            type="checkbox"
            value={value}
            checked={isSelected}
            onChange={handleChange}
            disabled={isDisabled}
            className="sr-only"
          />
          {isSelected && (
            <span className="text-primary-600 mr-1">
              <CheckIcon />
            </span>
          )}
          {icon && <span className="mr-1">{icon}</span>}
          {label}
        </label>
      );
    }

    return (
      <label
        className={cn(
          optionVariants({ variant, selected: isSelected, disabled: isDisabled }),
          className
        )}
      >
        {variant === 'default' && (
          <div className="relative flex items-center h-5 mt-0.5">
            <input
              ref={ref}
              type="checkbox"
              value={value}
              checked={isSelected}
              onChange={handleChange}
              disabled={isDisabled}
              className={cn(
                'h-5 w-5 rounded border-2 transition-all duration-200',
                'cursor-pointer focus:outline-none',
                isSelected
                  ? 'border-primary-600 bg-primary-600'
                  : 'border-gray-300 hover:border-gray-400',
                isDisabled && 'cursor-not-allowed opacity-50'
              )}
            />
            {isSelected && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-white">
                <CheckIcon />
              </div>
            )}
          </div>
        )}

        {variant === 'cards' && (
          <>
            <input
              ref={ref}
              type="checkbox"
              value={value}
              checked={isSelected}
              onChange={handleChange}
              disabled={isDisabled}
              className="sr-only"
            />
            <div
              className={cn(
                'h-5 w-5 rounded border-2 shrink-0 flex items-center justify-center',
                isSelected ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300'
              )}
            >
              {isSelected && <CheckIcon />}
            </div>
          </>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {icon && <span className="text-gray-400">{icon}</span>}
            <span
              className={cn(
                'text-sm font-medium',
                isDisabled ? 'text-gray-400' : 'text-gray-900'
              )}
            >
              {label}
            </span>
          </div>
          {description && (
            <p
              className={cn(
                'text-sm mt-0.5',
                isDisabled ? 'text-gray-400' : 'text-gray-500'
              )}
            >
              {description}
            </p>
          )}
        </div>
      </label>
    );
  }
);

CheckboxOption.displayName = 'CheckboxOption';

export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(
  (
    {
      children,
      value: controlledValue,
      defaultValue = [],
      onChange,
      disabled = false,
      variant = 'default',
      orientation = 'vertical',
      label,
      error,
      helperText,
      required,
      min,
      max,
      className,
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState(defaultValue);
    const value = controlledValue !== undefined ? controlledValue : internalValue;

    const handleChange = (newValue: string[]) => {
      // Check max limit
      if (max && newValue.length > max) return;

      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const minError = min && value.length < min;

    return (
      <div ref={ref} className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
            {required && <span className="text-error-500 ml-1">*</span>}
            {min && <span className="text-gray-400 ml-1">(min {min})</span>}
          </label>
        )}

        <CheckboxGroupContext.Provider value={{ value, onChange: handleChange, disabled, variant: variant ?? 'default' }}>
          <div
            role="group"
            aria-label={label}
            className={cn(checkboxGroupVariants({ orientation, variant }), className)}
          >
            {children}
          </div>
        </CheckboxGroupContext.Provider>

        {(error || minError) && (
          <p className="mt-2 text-sm text-error-600 flex items-center gap-1" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {error || `Please select at least ${min} option(s)`}
          </p>
        )}

        {helperText && !error && !minError && (
          <p className="mt-2 text-sm text-gray-500">{helperText}</p>
        )}
      </div>
    );
  }
);

CheckboxGroup.displayName = 'CheckboxGroup';

// Attach Option as static property
(CheckboxGroup as any).Option = CheckboxOption;
