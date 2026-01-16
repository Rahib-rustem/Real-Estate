import { forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Tag Component
 *
 * Compact labels for categorization, filtering, and status indication.
 *
 * @example
 * // Basic tag
 * <Tag>Category</Tag>
 *
 * @example
 * // Removable tag
 * <Tag removable onRemove={() => handleRemove()}>Filter</Tag>
 *
 * @example
 * // Interactive tags
 * <Tag clickable onClick={() => handleClick()}>Click me</Tag>
 */

const tagVariants = cva(
  [
    'inline-flex items-center gap-1.5 font-medium',
    'transition-colors duration-150',
  ],
  {
    variants: {
      variant: {
        default: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
        primary: 'bg-primary-100 text-primary-700 hover:bg-primary-200',
        success: 'bg-success-100 text-success-700 hover:bg-success-200',
        warning: 'bg-warning-100 text-warning-700 hover:bg-warning-200',
        error: 'bg-error-100 text-error-700 hover:bg-error-200',
        info: 'bg-info-100 text-info-700 hover:bg-info-200',
        outline: 'bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50',
      },
      size: {
        sm: 'px-2 py-0.5 text-xs rounded',
        md: 'px-2.5 py-1 text-sm rounded-md',
        lg: 'px-3 py-1.5 text-base rounded-lg',
      },
      clickable: {
        true: 'cursor-pointer',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      clickable: false,
    },
  }
);

export interface TagProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'>,
    VariantProps<typeof tagVariants> {
  /**
   * Icon to show before text
   */
  icon?: React.ReactNode;

  /**
   * Show remove button
   */
  removable?: boolean;

  /**
   * Callback when remove is clicked
   */
  onRemove?: () => void;

  /**
   * Make tag clickable
   */
  clickable?: boolean;

  /**
   * Click handler
   */
  onClick?: () => void;

  /**
   * Disabled state
   */
  disabled?: boolean;
}

export const Tag = forwardRef<HTMLSpanElement, TagProps>(
  (
    {
      className,
      variant,
      size,
      icon,
      removable = false,
      onRemove,
      clickable = false,
      onClick,
      disabled = false,
      children,
      ...props
    },
    ref
  ) => {
    const handleClick = () => {
      if (!disabled && clickable && onClick) {
        onClick();
      }
    };

    const handleRemove = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!disabled && onRemove) {
        onRemove();
      }
    };

    return (
      <span
        ref={ref}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable && !disabled ? 0 : undefined}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (clickable && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleClick();
          }
        }}
        className={cn(
          tagVariants({ variant, size, clickable }),
          disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
          className
        )}
        {...props}
      >
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {children}
        {removable && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            className={cn(
              'flex-shrink-0 -mr-1 ml-0.5 p-0.5 rounded',
              'hover:bg-black/10 focus:outline-none focus:ring-1 focus:ring-current',
              'disabled:cursor-not-allowed'
            )}
            aria-label="Remove"
          >
            <svg
              className={cn(
                size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'
              )}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </span>
    );
  }
);

Tag.displayName = 'Tag';

/**
 * TagGroup Component
 *
 * Container for grouping multiple tags.
 */
export interface TagGroupProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Gap between tags
   * @default 'md'
   */
  gap?: 'sm' | 'md' | 'lg';
}

const gapClasses = {
  sm: 'gap-1',
  md: 'gap-2',
  lg: 'gap-3',
};

export const TagGroup = forwardRef<HTMLDivElement, TagGroupProps>(
  ({ className, gap = 'md', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex flex-wrap', gapClasses[gap], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TagGroup.displayName = 'TagGroup';
