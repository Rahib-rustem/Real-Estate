import Link from 'next/link';
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  forwardRef,
  HTMLAttributes,
} from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Dropdown Component
 *
 * Accessible dropdown menu with keyboard navigation.
 * Follows WAI-ARIA Menu pattern.
 *
 * @example
 * // Basic dropdown
 * <Dropdown>
 *   <DropdownTrigger>
 *     <Button>Options</Button>
 *   </DropdownTrigger>
 *   <DropdownMenu>
 *     <DropdownItem onClick={() => console.log('Edit')}>Edit</DropdownItem>
 *     <DropdownItem onClick={() => console.log('Delete')}>Delete</DropdownItem>
 *   </DropdownMenu>
 * </Dropdown>
 *
 * @example
 * // With icons and dividers
 * <Dropdown>
 *   <DropdownTrigger>...</DropdownTrigger>
 *   <DropdownMenu>
 *     <DropdownItem icon={<EditIcon />}>Edit</DropdownItem>
 *     <DropdownDivider />
 *     <DropdownItem icon={<DeleteIcon />} variant="danger">Delete</DropdownItem>
 *   </DropdownMenu>
 * </Dropdown>
 */

// Dropdown Context
interface DropdownContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLElement>;
}

const DropdownContext = createContext<DropdownContextValue | null>(null);

const useDropdownContext = () => {
  const context = useContext(DropdownContext);
  if (!context) {
    throw new Error('Dropdown components must be used within a Dropdown provider');
  }
  return context;
};

// Dropdown Container
export interface DropdownProps {
  /**
   * Whether dropdown is initially open
   */
  defaultOpen?: boolean;

  /**
   * Controlled open state
   */
  open?: boolean;

  /**
   * Callback when open state changes
   */
  onOpenChange?: (open: boolean) => void;

  /**
   * Dropdown content
   */
  children: React.ReactNode;

  /**
   * Custom className
   */
  className?: string;
}

export const Dropdown = ({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  className,
}: DropdownProps) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const triggerRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setIsOpen = useCallback(
    (open: boolean) => {
      if (!isControlled) {
        setInternalOpen(open);
      }
      onOpenChange?.(open);
    },
    [isControlled, onOpenChange]
  );

  // Close on outside click (check container so clicks on menu don't close)
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, setIsOpen]);

  // Close on escape
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, setIsOpen]);

  return (
    <DropdownContext.Provider value={{ isOpen, setIsOpen, triggerRef }}>
      <div ref={containerRef} className={cn('relative inline-block', className)}>{children}</div>
    </DropdownContext.Provider>
  );
};

Dropdown.displayName = 'Dropdown';

// Dropdown Trigger
export interface DropdownTriggerProps {
  children: React.ReactElement;
  asChild?: boolean;
}

export const DropdownTrigger = ({ children, asChild }: DropdownTriggerProps) => {
  const { isOpen, setIsOpen, triggerRef } = useDropdownContext();

  const handleClick = () => {
    setIsOpen(!isOpen);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(!isOpen);
    }
    if (e.key === 'ArrowDown' && !isOpen) {
      e.preventDefault();
      setIsOpen(true);
    }
  };

  // Clone the child element with additional props
  const child = children as React.ReactElement<any>;

  return (
    <>
      {React.cloneElement(child, {
        ref: triggerRef,
        onClick: (e: React.MouseEvent) => {
          child.props.onClick?.(e);
          handleClick();
        },
        onKeyDown: (e: React.KeyboardEvent) => {
          child.props.onKeyDown?.(e);
          handleKeyDown(e);
        },
        'aria-haspopup': 'menu',
        'aria-expanded': isOpen,
      })}
    </>
  );
};

import React from 'react';

DropdownTrigger.displayName = 'DropdownTrigger';

// Dropdown Menu
const dropdownMenuVariants = cva(
  [
    'absolute z-50 min-w-[180px] py-1',
    'bg-white rounded-lg shadow-lg border border-gray-200',
    'transform transition-all duration-150',
  ],
  {
    variants: {
      align: {
        start: 'left-0',
        center: 'left-1/2 -translate-x-1/2',
        end: 'right-0',
      },
      side: {
        top: 'bottom-full mb-1',
        bottom: 'top-full mt-1',
      },
      isOpen: {
        true: 'opacity-100 scale-100 visible',
        false: 'opacity-0 scale-95 invisible pointer-events-none',
      },
    },
    defaultVariants: {
      align: 'start',
      side: 'bottom',
      isOpen: false,
    },
  }
);

export interface DropdownMenuProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof dropdownMenuVariants> {}

export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(
  ({ className, align, side, children, ...props }, ref) => {
    const { isOpen } = useDropdownContext();

    return (
      <div
        ref={ref}
        role="menu"
        className={cn(dropdownMenuVariants({ align, side, isOpen }), className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DropdownMenu.displayName = 'DropdownMenu';

// Dropdown Item
const dropdownItemVariants = cva(
  [
    'w-full flex items-center gap-2 px-4 py-2',
    'text-sm text-left transition-colors',
    'focus:outline-none',
    'disabled:opacity-50 disabled:pointer-events-none',
  ],
  {
    variants: {
      variant: {
        default: 'text-gray-700 hover:bg-gray-100 focus:bg-gray-100',
        danger: 'text-error-600 hover:bg-error-50 focus:bg-error-50',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface DropdownItemProps
  extends Omit<HTMLAttributes<HTMLButtonElement>, 'disabled'>,
    VariantProps<typeof dropdownItemVariants> {
  /**
   * Icon to show before label
   */
  icon?: React.ReactNode;

  /**
   * Disable this item
   */
  disabled?: boolean;

  /**
   * Shortcut hint
   */
  shortcut?: string;
}

export const DropdownItem = forwardRef<HTMLButtonElement, DropdownItemProps>(
  (
    { className, variant, icon, disabled, shortcut, children, onClick, ...props },
    ref
  ) => {
    const { setIsOpen } = useDropdownContext();

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e);
      setIsOpen(false);
    };

    return (
      <button
        ref={ref}
        role="menuitem"
        type="button"
        disabled={disabled}
        onClick={handleClick}
        className={cn(dropdownItemVariants({ variant }), className)}
        {...props}
      >
        {icon && <span className="w-5 h-5 flex-shrink-0">{icon}</span>}
        <span className="flex-1">{children}</span>
        {shortcut && (
          <span className="ml-auto text-xs text-gray-400">{shortcut}</span>
        )}
      </button>
    );
  }
);

DropdownItem.displayName = 'DropdownItem';

// Dropdown Link Item (for navigation)
export interface DropdownLinkItemProps
  extends Omit<HTMLAttributes<HTMLAnchorElement>, 'href'>,
    VariantProps<typeof dropdownItemVariants> {
  href: string;
  icon?: React.ReactNode;
}

export const DropdownLinkItem = forwardRef<HTMLAnchorElement, DropdownLinkItemProps>(
  ({ className, variant, icon, href, children, onClick, ...props }, ref) => {
    const { setIsOpen } = useDropdownContext();

    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);
      setIsOpen(false);
    };

    return (
      <Link
        ref={ref}
        href={href}
        role="menuitem"
        onClick={handleClick}
        className={cn(dropdownItemVariants({ variant }), 'block no-underline', className)}
        {...props}
      >
        {icon && <span className="w-5 h-5 flex-shrink-0">{icon}</span>}
        <span className="flex-1">{children}</span>
      </Link>
    );
  }
);

DropdownLinkItem.displayName = 'DropdownLinkItem';

// Dropdown Divider
export const DropdownDivider = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    role="separator"
    className={cn('my-1 h-px bg-gray-200', className)}
    {...props}
  />
));

DropdownDivider.displayName = 'DropdownDivider';

// Dropdown Label
export const DropdownLabel = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('px-4 py-2 text-xs font-semibold text-gray-500 uppercase', className)}
    {...props}
  >
    {children}
  </div>
));

DropdownLabel.displayName = 'DropdownLabel';
