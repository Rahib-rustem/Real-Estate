import { forwardRef, useState, useRef, useEffect, InputHTMLAttributes, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * SearchInput Component
 *
 * A search input with debouncing, clear button, and loading state.
 *
 * @example
 * <SearchInput
 *   value={query}
 *   onChange={setQuery}
 *   placeholder="Search listings..."
 *   onSearch={handleSearch}
 * />
 */

const searchVariants = cva(
  [
    'flex items-center w-full rounded-md border bg-white',
    'transition-all duration-200',
    'focus-within:ring-2 focus-within:ring-offset-0',
  ],
  {
    variants: {
      variant: {
        default: [
          'border-gray-300',
          'hover:border-gray-400',
          'focus-within:border-primary-500 focus-within:ring-primary-500',
        ],
        filled: [
          'border-transparent bg-gray-100',
          'hover:bg-gray-200',
          'focus-within:bg-white focus-within:border-primary-500 focus-within:ring-primary-500',
        ],
      },
      size: {
        sm: 'h-8 text-sm',
        md: 'h-10 text-base',
        lg: 'h-12 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onChange'>,
    VariantProps<typeof searchVariants> {
  /** Search value */
  value?: string;
  /** Change handler */
  onChange?: (value: string) => void;
  /** Search submit handler */
  onSearch?: (value: string) => void;
  /** Debounce delay in ms */
  debounceMs?: number;
  /** Show clear button */
  showClear?: boolean;
  /** Loading state */
  isLoading?: boolean;
  /** Custom left icon */
  leftIcon?: ReactNode;
  /** Custom right element */
  rightElement?: ReactNode;
  /** Container className */
  containerClassName?: string;
}

// Search icon
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
);

// Loading spinner
const Spinner = () => (
  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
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
);

// Clear icon
const ClearIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value: controlledValue,
      onChange,
      onSearch,
      debounceMs = 300,
      showClear = true,
      isLoading = false,
      variant,
      size = 'md',
      leftIcon,
      rightElement,
      className,
      containerClassName,
      placeholder = 'Search...',
      disabled,
      ...props
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState('');
    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const value = controlledValue !== undefined ? controlledValue : internalValue;
    const hasValue = value.length > 0;

    // Merge refs
    const setRefs = (element: HTMLInputElement | null) => {
      inputRef.current = element;
      if (typeof ref === 'function') {
        ref(element);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLInputElement | null>).current = element;
      }
    };

    // Debounced search
    useEffect(() => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      if (onSearch && value) {
        debounceRef.current = setTimeout(() => {
          onSearch(value);
        }, debounceMs);
      }

      return () => {
        if (debounceRef.current) {
          clearTimeout(debounceRef.current);
        }
      };
    }, [value, debounceMs, onSearch]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const handleClear = () => {
      setInternalValue('');
      onChange?.('');
      onSearch?.('');
      inputRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && onSearch) {
        e.preventDefault();
        onSearch(value);
      }
      if (e.key === 'Escape' && hasValue) {
        handleClear();
      }
    };

    return (
      <div className={cn('w-full', containerClassName)}>
        <div className={cn(searchVariants({ variant, size }), className)}>
          {/* Left Icon */}
          <div
            className={cn(
              'flex items-center justify-center shrink-0 text-gray-400',
              size === 'sm' ? 'w-8' : size === 'md' ? 'w-10' : 'w-12'
            )}
          >
            {isLoading ? <Spinner /> : leftIcon || <SearchIcon />}
          </div>

          {/* Input */}
          <input
            ref={setRefs}
            type="search"
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={placeholder}
            className={cn(
              'flex-1 bg-transparent text-gray-900 placeholder:text-gray-400',
              'focus:outline-none',
              'disabled:cursor-not-allowed disabled:text-gray-500',
              // Hide default search styling
              '[&::-webkit-search-cancel-button]:hidden',
              '[&::-webkit-search-decoration]:hidden'
            )}
            aria-label="Search"
            {...props}
          />

          {/* Right Elements */}
          <div className="flex items-center gap-1 pr-2">
            {/* Clear Button */}
            {showClear && hasValue && !isLoading && (
              <button
                type="button"
                onClick={handleClear}
                className={cn(
                  'p-1 rounded-full text-gray-400',
                  'hover:text-gray-600 hover:bg-gray-100',
                  'focus:outline-none focus:ring-2 focus:ring-primary-500',
                  'transition-colors'
                )}
                aria-label="Clear search"
              >
                <ClearIcon />
              </button>
            )}

            {/* Custom Right Element */}
            {rightElement}
          </div>
        </div>
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
