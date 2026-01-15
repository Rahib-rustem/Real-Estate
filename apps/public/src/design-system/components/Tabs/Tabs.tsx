import { createContext, useContext, useState, useCallback, forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Tabs Component
 *
 * Accessible tabs with multiple style variants.
 * Follows WAI-ARIA Tabs pattern.
 *
 * @example
 * // Basic tabs
 * <Tabs defaultValue="tab1">
 *   <TabList>
 *     <Tab value="tab1">Tab 1</Tab>
 *     <Tab value="tab2">Tab 2</Tab>
 *   </TabList>
 *   <TabPanel value="tab1">Content 1</TabPanel>
 *   <TabPanel value="tab2">Content 2</TabPanel>
 * </Tabs>
 *
 * @example
 * // Controlled tabs
 * <Tabs value={activeTab} onChange={setActiveTab} variant="pills">
 *   <TabList>
 *     <Tab value="overview">Overview</Tab>
 *     <Tab value="details">Details</Tab>
 *   </TabList>
 * </Tabs>
 */

// Tab Context
interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
  variant: TabsVariant;
}

type TabsVariant = 'default' | 'pills' | 'underline' | 'enclosed';

const TabsContext = createContext<TabsContextValue | null>(null);

const useTabsContext = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tab components must be used within a Tabs provider');
  }
  return context;
};

// Tabs Container
export interface TabsProps {
  /**
   * Current active tab value (controlled)
   */
  value?: string;

  /**
   * Default active tab value (uncontrolled)
   */
  defaultValue?: string;

  /**
   * Callback when active tab changes
   */
  onChange?: (value: string) => void;

  /**
   * Visual variant
   * @default 'default'
   */
  variant?: TabsVariant;

  /**
   * Tab content
   */
  children: React.ReactNode;

  /**
   * Custom className
   */
  className?: string;
}

export const Tabs = ({
  value: controlledValue,
  defaultValue = '',
  onChange,
  variant = 'default',
  children,
  className,
}: TabsProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : internalValue;

  const handleChange = useCallback(
    (newValue: string) => {
      if (!isControlled) {
        setInternalValue(newValue);
      }
      onChange?.(newValue);
    },
    [isControlled, onChange]
  );

  return (
    <TabsContext.Provider value={{ value, onChange: handleChange, variant }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
};

Tabs.displayName = 'Tabs';

// Tab List
const tabListVariants = cva(['flex'], {
  variants: {
    variant: {
      default: 'border-b border-gray-200 gap-0',
      pills: 'gap-2 bg-gray-100 p-1 rounded-lg',
      underline: 'border-b border-gray-200 gap-4',
      enclosed: 'gap-0 border-b border-gray-200',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Whether to stretch tabs to fill container
   */
  stretch?: boolean;
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(
  ({ className, stretch, children, ...props }, ref) => {
    const { variant } = useTabsContext();

    return (
      <div
        ref={ref}
        role="tablist"
        className={cn(
          tabListVariants({ variant }),
          stretch && 'w-full',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabList.displayName = 'TabList';

// Tab Button
const tabVariants = cva(
  [
    'relative inline-flex items-center justify-center',
    'font-medium transition-all duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:opacity-50 disabled:pointer-events-none',
  ],
  {
    variants: {
      variant: {
        default: [
          'px-4 py-2.5 -mb-px',
          'text-gray-500 hover:text-gray-700',
          'border-b-2 border-transparent',
          'data-[selected=true]:text-primary-600 data-[selected=true]:border-primary-600',
        ],
        pills: [
          'px-4 py-2 rounded-md',
          'text-gray-600 hover:text-gray-900',
          'data-[selected=true]:bg-white data-[selected=true]:text-gray-900 data-[selected=true]:shadow-sm',
        ],
        underline: [
          'pb-3 -mb-px',
          'text-gray-500 hover:text-gray-700',
          'border-b-2 border-transparent',
          'data-[selected=true]:text-primary-600 data-[selected=true]:border-primary-600',
        ],
        enclosed: [
          'px-4 py-2.5 -mb-px',
          'text-gray-500 hover:text-gray-700',
          'border border-transparent rounded-t-lg',
          'data-[selected=true]:text-gray-900 data-[selected=true]:bg-white',
          'data-[selected=true]:border-gray-200 data-[selected=true]:border-b-white',
        ],
      },
      size: {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface TabProps
  extends Omit<HTMLAttributes<HTMLButtonElement>, 'onChange'>,
    VariantProps<typeof tabVariants> {
  /**
   * Tab value (must match TabPanel value)
   */
  value: string;

  /**
   * Disable this tab
   */
  disabled?: boolean;

  /**
   * Icon to show before label
   */
  icon?: React.ReactNode;

  /**
   * Count badge to show after label
   */
  count?: number;
}

export const Tab = forwardRef<HTMLButtonElement, TabProps>(
  ({ className, value, disabled, icon, count, children, size, ...props }, ref) => {
    const { value: selectedValue, onChange, variant } = useTabsContext();
    const isSelected = value === selectedValue;

    return (
      <button
        ref={ref}
        role="tab"
        type="button"
        aria-selected={isSelected}
        data-selected={isSelected}
        disabled={disabled}
        onClick={() => onChange(value)}
        className={cn(tabVariants({ variant, size }), className)}
        {...props}
      >
        {icon && <span className="mr-2">{icon}</span>}
        {children}
        {count !== undefined && (
          <span className={cn(
            'ml-2 px-2 py-0.5 text-xs rounded-full',
            isSelected
              ? 'bg-primary-100 text-primary-700'
              : 'bg-gray-100 text-gray-600'
          )}>
            {count}
          </span>
        )}
      </button>
    );
  }
);

Tab.displayName = 'Tab';

// Tab Panel
export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Panel value (must match Tab value)
   */
  value: string;
}

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(
  ({ className, value, children, ...props }, ref) => {
    const { value: selectedValue } = useTabsContext();
    const isSelected = value === selectedValue;

    if (!isSelected) return null;

    return (
      <div
        ref={ref}
        role="tabpanel"
        tabIndex={0}
        className={cn('mt-4 focus-visible:outline-none', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabPanel.displayName = 'TabPanel';
