import { createContext, useContext, forwardRef, ReactNode, useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * RadioGroup Component
 *
 * A group of radio buttons with consistent styling and easy state management.
 *
 * @example
 * <RadioGroup value={selected} onChange={setSelected}>
 *   <RadioGroup.Option value="1" label="Option 1" />
 *   <RadioGroup.Option value="2" label="Option 2" />
 * </RadioGroup>
 *
 * @example
 * // Card-style options
 * <RadioGroup variant="cards" value={plan} onChange={setPlan}>
 *   <RadioGroup.Option value="basic" label="Basic" description="$9/mo" />
 *   <RadioGroup.Option value="pro" label="Pro" description="$29/mo" />
 * </RadioGroup>
 */

type RadioGroupContextValue = {
  value: string;
  onChange: (value: string) => void;
  name: string;
  disabled: boolean;
  variant: 'default' | 'cards' | 'buttons';
};

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

const useRadioGroupContext = () => {
  const context = useContext(RadioGroupContext);
  if (!context) throw new Error('RadioGroup.Option must be used within RadioGroup');
  return context;
};

const radioGroupVariants = cva('', {
  variants: {
    orientation: {
      horizontal: 'flex flex-row flex-wrap',
      vertical: 'flex flex-col',
    },
    variant: {
      default: 'gap-3',
      cards: 'gap-4',
      buttons: 'inline-flex rounded-lg border border-gray-200 p-1 bg-gray-50',
    },
  },
  compoundVariants: [
    { orientation: 'horizontal', variant: 'buttons', className: 'flex-row' },
  ],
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
        buttons: [
          'px-4 py-2 text-sm font-medium rounded-md',
          'hover:bg-gray-100',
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
      { variant: 'buttons', selected: true, className: 'bg-white shadow-sm text-primary-600' },
      { variant: 'buttons', selected: false, className: 'text-gray-600' },
    ],
    defaultVariants: {
      variant: 'default',
      selected: false,
      disabled: false,
    },
  }
);

export interface RadioGroupProps extends VariantProps<typeof radioGroupVariants> {
  children: ReactNode;
  /** Selected value */
  value?: string;
  /** Default value for uncontrolled */
  defaultValue?: string;
  /** Change handler */
  onChange?: (value: string) => void;
  /** Group name */
  name?: string;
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
  /** Custom className */
  className?: string;
}

export interface RadioOptionProps {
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
  /** Icon or image */
  icon?: ReactNode;
}

export const RadioOption = forwardRef<HTMLInputElement, RadioOptionProps>(
  ({ value, label, description, disabled: optionDisabled, className, icon }, ref) => {
    const { value: selectedValue, onChange, name, disabled: groupDisabled, variant } = useRadioGroupContext();

    const isSelected = value === selectedValue;
    const isDisabled = optionDisabled || groupDisabled;

    const handleChange = () => {
      if (!isDisabled) {
        onChange(value);
      }
    };

    if (variant === 'buttons') {
      return (
        <label
          className={cn(
            optionVariants({ variant, selected: isSelected, disabled: isDisabled }),
            className
          )}
        >
          <input
            ref={ref}
            type="radio"
            name={name}
            value={value}
            checked={isSelected}
            onChange={handleChange}
            disabled={isDisabled}
            className="sr-only"
          />
          {icon && <span className="mr-2">{icon}</span>}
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
              type="radio"
              name={name}
              value={value}
              checked={isSelected}
              onChange={handleChange}
              disabled={isDisabled}
              className={cn(
                'h-5 w-5 rounded-full border-2 transition-all duration-200',
                'cursor-pointer focus:outline-none',
                isSelected
                  ? 'border-primary-600 bg-primary-600'
                  : 'border-gray-300 hover:border-gray-400',
                isDisabled && 'cursor-not-allowed opacity-50'
              )}
            />
            {isSelected && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-2 h-2 rounded-full bg-white" />
              </div>
            )}
          </div>
        )}

        {variant === 'cards' && (
          <>
            <input
              ref={ref}
              type="radio"
              name={name}
              value={value}
              checked={isSelected}
              onChange={handleChange}
              disabled={isDisabled}
              className="sr-only"
            />
            <div
              className={cn(
                'h-5 w-5 rounded-full border-2 shrink-0 flex items-center justify-center',
                isSelected ? 'border-primary-600 bg-primary-600' : 'border-gray-300'
              )}
            >
              {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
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

RadioOption.displayName = 'RadioOption';

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      children,
      value: controlledValue,
      defaultValue = '',
      onChange,
      name = `radio-group-${Math.random().toString(36).slice(2, 9)}`,
      disabled = false,
      variant = 'default',
      orientation = 'vertical',
      label,
      error,
      helperText,
      required,
      className,
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState(defaultValue);
    const value = controlledValue !== undefined ? controlledValue : internalValue;

    const handleChange = (newValue: string) => {
      setInternalValue(newValue);
      onChange?.(newValue);
    };

    return (
      <div ref={ref} className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
            {required && <span className="text-error-500 ml-1">*</span>}
          </label>
        )}

        <RadioGroupContext.Provider value={{ value, onChange: handleChange, name, disabled, variant: variant ?? 'default' }}>
          <div
            role="radiogroup"
            aria-label={label}
            className={cn(radioGroupVariants({ orientation, variant }), className)}
          >
            {children}
          </div>
        </RadioGroupContext.Provider>

        {error && (
          <p className="mt-2 text-sm text-error-600 flex items-center gap-1" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {error}
          </p>
        )}

        {helperText && !error && (
          <p className="mt-2 text-sm text-gray-500">{helperText}</p>
        )}
      </div>
    );
  }
);

RadioGroup.displayName = 'RadioGroup';

// Attach Option as static property
(RadioGroup as any).Option = RadioOption;
