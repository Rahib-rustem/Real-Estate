import { forwardRef, useState, useRef, useEffect, InputHTMLAttributes, useId } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * PhoneInput Component
 *
 * A phone number input with country code selector and formatting.
 * Optimized for Azerbaijan phone numbers but supports other formats.
 *
 * @example
 * <PhoneInput
 *   value={phone}
 *   onChange={setPhone}
 *   countryCode="+994"
 * />
 */

const inputVariants = cva(
  [
    'flex-1 w-full bg-transparent',
    'text-gray-900 placeholder:text-gray-400',
    'focus:outline-none',
    'disabled:cursor-not-allowed disabled:text-gray-500',
  ],
  {
    variants: {
      size: {
        sm: 'text-sm py-1.5',
        md: 'text-base py-2',
        lg: 'text-lg py-2.5',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

const containerVariants = cva(
  [
    'flex items-center rounded-md border',
    'transition-colors duration-200',
    'focus-within:ring-2 focus-within:ring-offset-0',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300 bg-white',
          'hover:border-gray-400',
          'focus-within:border-primary-500 focus-within:ring-primary-500',
        ],
        error: [
          'border-error-500 bg-white',
          'focus-within:border-error-500 focus-within:ring-error-500',
        ],
      },
      size: {
        sm: 'h-8',
        md: 'h-10',
        lg: 'h-12',
      },
      disabled: {
        true: 'bg-gray-50 cursor-not-allowed',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      disabled: false,
    },
  }
);

// Common country codes for Azerbaijan region
const countryCodes = [
  { code: '+994', country: 'AZ', flag: '🇦🇿', label: 'Azerbaijan' },
  { code: '+90', country: 'TR', flag: '🇹🇷', label: 'Turkey' },
  { code: '+7', country: 'RU', flag: '🇷🇺', label: 'Russia' },
  { code: '+380', country: 'UA', flag: '🇺🇦', label: 'Ukraine' },
  { code: '+995', country: 'GE', flag: '🇬🇪', label: 'Georgia' },
];

export interface PhoneInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange' | 'value'>,
    VariantProps<typeof inputVariants> {
  /** Phone number value */
  value?: string;
  /** Country code */
  countryCode?: string;
  /** Change handler */
  onChange?: (value: string) => void;
  /** Country code change handler */
  onCountryCodeChange?: (code: string) => void;
  /** Show country selector */
  showCountrySelector?: boolean;
  /** Label text */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Required field */
  required?: boolean;
  /** Container className */
  containerClassName?: string;
  /** Format display value */
  formatValue?: boolean;
}

// Format phone number for display
const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2, 5)}-${digits.slice(5)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 5)}-${digits.slice(5, 7)}-${digits.slice(7, 9)}`;
};

/**
 * Strip country code prefix from a digit string.
 * Handles:  +994 XXXXXXXXX  →  XXXXXXXXX
 *           0994 XXXXXXXXX  →  XXXXXXXXX
 *           994 XXXXXXXXX  (>9 digits) →  XXXXXXXXX
 *           0 XXXXXXXXX (>9 digits)    →  XXXXXXXXX
 */
const stripCountryCode = (digits: string): string => {
  if ((digits.startsWith('994') || digits.startsWith('0994')) && digits.length > 9) {
    return digits.startsWith('0') ? digits.slice(4) : digits.slice(3);
  }
  if (digits.startsWith('0') && digits.length > 9) {
    return digits.slice(1);
  }
  return digits;
};

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      value = '',
      countryCode = '+994',
      onChange,
      onCountryCodeChange,
      showCountrySelector = true,
      size = 'md',
      label,
      error,
      helperText,
      required,
      disabled,
      className,
      containerClassName,
      placeholder = '(XX) XXX-XX-XX',
      formatValue = true,
      id,
      ...props
    },
    ref
  ) => {
    const [showDropdown, setShowDropdown] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState(
      countryCodes.find((c) => c.code === countryCode) || countryCodes[0]
    );
    const dropdownRef = useRef<HTMLDivElement>(null);
    const generatedId = useId();
    const inputId = id || `phone-input-${generatedId}`;

    const hasError = !!error;
    const variant = hasError ? 'error' : 'default';

    // Handle click outside
    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
          setShowDropdown(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Handle input change
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = stripCountryCode(e.target.value.replace(/\D/g, '')).slice(0, 9);
      onChange?.(rawValue);
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const rawValue = stripCountryCode(e.clipboardData.getData('text').replace(/\D/g, '')).slice(0, 9);
      onChange?.(rawValue);
    };

    // Handle country selection
    const handleCountrySelect = (country: (typeof countryCodes)[0]) => {
      setSelectedCountry(country);
      onCountryCodeChange?.(country.code);
      setShowDropdown(false);
    };

    const displayValue = formatValue ? formatPhoneNumber(value) : value;

    return (
      <div className={cn('w-full', containerClassName)}>
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1.5">
            {label}
            {required && <span className="text-error-500 ml-1">*</span>}
          </label>
        )}

        <div
          className={cn(
            containerVariants({ variant, size, disabled }),
            className
          )}
        >
          {/* Country Code Selector */}
          {showCountrySelector && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => !disabled && setShowDropdown(!showDropdown)}
                disabled={disabled}
                className={cn(
                  'flex items-center gap-1.5 px-3 h-full border-r border-gray-200',
                  'hover:bg-gray-50 transition-colors',
                  'focus:outline-none focus:bg-gray-50',
                  disabled && 'cursor-not-allowed'
                )}
              >
                <span className="text-lg">{selectedCountry.flag}</span>
                <span className="text-sm font-medium text-gray-700">{selectedCountry.code}</span>
                <svg
                  className={cn(
                    'w-4 h-4 text-gray-400 transition-transform',
                    showDropdown && 'rotate-180'
                  )}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown */}
              {showDropdown && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  {countryCodes.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleCountrySelect(country)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2 text-left',
                        'hover:bg-gray-50 transition-colors',
                        country.code === selectedCountry.code && 'bg-primary-50'
                      )}
                    >
                      <span className="text-lg">{country.flag}</span>
                      <span className="text-sm font-medium text-gray-900">{country.label}</span>
                      <span className="text-sm text-gray-500 ml-auto">{country.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Input */}
          <input
            ref={ref}
            id={inputId}
            type="tel"
            autoComplete="tel-national"
            value={displayValue}
            onChange={handleChange}
            onPaste={handlePaste}
            disabled={disabled}
            placeholder={placeholder}
            className={cn(inputVariants({ size }), 'px-3')}
            aria-invalid={hasError}
            aria-describedby={hasError ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          />
        </div>

        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-error-600 flex items-center gap-1" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {error}
          </p>
        )}

        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

PhoneInput.displayName = 'PhoneInput';
