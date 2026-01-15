import { createContext, useContext, useState, useCallback, forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Accordion Component
 *
 * Collapsible content sections with animation support.
 * Follows WAI-ARIA Accordion pattern.
 *
 * @example
 * // Single expand accordion
 * <Accordion type="single" defaultValue="item-1">
 *   <AccordionItem value="item-1">
 *     <AccordionTrigger>Section 1</AccordionTrigger>
 *     <AccordionContent>Content 1</AccordionContent>
 *   </AccordionItem>
 *   <AccordionItem value="item-2">
 *     <AccordionTrigger>Section 2</AccordionTrigger>
 *     <AccordionContent>Content 2</AccordionContent>
 *   </AccordionItem>
 * </Accordion>
 *
 * @example
 * // Multiple expand accordion
 * <Accordion type="multiple" defaultValue={['item-1']}>
 *   ...
 * </Accordion>
 */

// Accordion Context
interface AccordionContextValue {
  expandedItems: string[];
  toggleItem: (value: string) => void;
  type: 'single' | 'multiple';
  variant: 'default' | 'bordered' | 'separated';
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

const useAccordionContext = () => {
  const context = useContext(AccordionContext);
  if (!context) {
    throw new Error('Accordion components must be used within an Accordion provider');
  }
  return context;
};

// Accordion Item Context
interface AccordionItemContextValue {
  value: string;
  isExpanded: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

const useAccordionItemContext = () => {
  const context = useContext(AccordionItemContext);
  if (!context) {
    throw new Error('AccordionTrigger and AccordionContent must be used within an AccordionItem');
  }
  return context;
};

// Accordion Container
export interface AccordionProps {
  /**
   * Type of accordion behavior
   * @default 'single'
   */
  type?: 'single' | 'multiple';

  /**
   * Default expanded items
   */
  defaultValue?: string | string[];

  /**
   * Controlled expanded items
   */
  value?: string | string[];

  /**
   * Callback when expanded items change
   */
  onChange?: (value: string | string[]) => void;

  /**
   * Visual variant
   * @default 'default'
   */
  variant?: 'default' | 'bordered' | 'separated';

  /**
   * Accordion content
   */
  children: React.ReactNode;

  /**
   * Custom className
   */
  className?: string;
}

export const Accordion = ({
  type = 'single',
  defaultValue,
  value: controlledValue,
  onChange,
  variant = 'default',
  children,
  className,
}: AccordionProps) => {
  const normalizeValue = (val: string | string[] | undefined): string[] => {
    if (val === undefined) return [];
    return Array.isArray(val) ? val : [val];
  };

  const [internalValue, setInternalValue] = useState<string[]>(
    normalizeValue(defaultValue)
  );

  const isControlled = controlledValue !== undefined;
  const expandedItems = isControlled
    ? normalizeValue(controlledValue)
    : internalValue;

  const toggleItem = useCallback(
    (itemValue: string) => {
      let newValue: string[];

      if (type === 'single') {
        newValue = expandedItems.includes(itemValue) ? [] : [itemValue];
      } else {
        newValue = expandedItems.includes(itemValue)
          ? expandedItems.filter((v) => v !== itemValue)
          : [...expandedItems, itemValue];
      }

      if (!isControlled) {
        setInternalValue(newValue);
      }

      onChange?.(type === 'single' ? (newValue[0] || '') : newValue);
    },
    [type, expandedItems, isControlled, onChange]
  );

  return (
    <AccordionContext.Provider
      value={{ expandedItems, toggleItem, type, variant }}
    >
      <div
        className={cn(
          variant === 'separated' && 'space-y-2',
          className
        )}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  );
};

Accordion.displayName = 'Accordion';

// Accordion Item
const accordionItemVariants = cva(['overflow-hidden'], {
  variants: {
    variant: {
      default: 'border-b border-gray-200 last:border-0',
      bordered: 'border border-gray-200 rounded-lg',
      separated: 'border border-gray-200 rounded-lg',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Unique value for this item
   */
  value: string;

  /**
   * Disable this item
   */
  disabled?: boolean;
}

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ className, value, disabled, children, ...props }, ref) => {
    const { expandedItems, variant } = useAccordionContext();
    const isExpanded = expandedItems.includes(value);

    return (
      <AccordionItemContext.Provider value={{ value, isExpanded }}>
        <div
          ref={ref}
          data-state={isExpanded ? 'open' : 'closed'}
          data-disabled={disabled || undefined}
          className={cn(
            accordionItemVariants({ variant }),
            disabled && 'opacity-50 pointer-events-none',
            className
          )}
          {...props}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  }
);

AccordionItem.displayName = 'AccordionItem';

// Accordion Trigger
export interface AccordionTriggerProps
  extends Omit<HTMLAttributes<HTMLButtonElement>, 'disabled'> {
  /**
   * Disable this trigger
   */
  disabled?: boolean;
}

export const AccordionTrigger = forwardRef<
  HTMLButtonElement,
  AccordionTriggerProps
>(({ className, disabled, children, ...props }, ref) => {
  const { toggleItem } = useAccordionContext();
  const { value, isExpanded } = useAccordionItemContext();

  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={isExpanded}
      disabled={disabled}
      onClick={() => toggleItem(value)}
      className={cn(
        'w-full flex items-center justify-between py-4 px-4',
        'text-left font-medium text-gray-900',
        'hover:bg-gray-50 transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset',
        'disabled:opacity-50 disabled:pointer-events-none',
        className
      )}
      {...props}
    >
      {children}
      <svg
        className={cn(
          'h-5 w-5 text-gray-500 transition-transform duration-200',
          isExpanded && 'rotate-180'
        )}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </button>
  );
});

AccordionTrigger.displayName = 'AccordionTrigger';

// Accordion Content
export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {}

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ className, children, ...props }, ref) => {
    const { isExpanded } = useAccordionItemContext();

    return (
      <div
        ref={ref}
        className={cn(
          'overflow-hidden transition-all duration-200',
          isExpanded ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
        )}
        aria-hidden={!isExpanded}
        {...props}
      >
        <div className={cn('px-4 pb-4 text-gray-600', className)}>
          {children}
        </div>
      </div>
    );
  }
);

AccordionContent.displayName = 'AccordionContent';
