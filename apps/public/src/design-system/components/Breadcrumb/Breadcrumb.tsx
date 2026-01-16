import { forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Breadcrumb Component
 *
 * Navigation breadcrumbs for hierarchical page structure.
 *
 * @example
 * <Breadcrumb>
 *   <BreadcrumbItem href="/">Home</BreadcrumbItem>
 *   <BreadcrumbItem href="/listings">Listings</BreadcrumbItem>
 *   <BreadcrumbItem current>Property Details</BreadcrumbItem>
 * </Breadcrumb>
 */

const breadcrumbVariants = cva(
  ['flex items-center flex-wrap gap-1'],
  {
    variants: {
      size: {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

export interface BreadcrumbProps
  extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof breadcrumbVariants> {
  /**
   * Custom separator element
   * @default '/'
   */
  separator?: React.ReactNode;
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  ({ className, size, separator = '/', children, ...props }, ref) => {
    const items = Array.isArray(children) ? children : [children];
    const filteredItems = items.filter(Boolean);

    return (
      <nav
        ref={ref}
        aria-label="Breadcrumb"
        className={cn(breadcrumbVariants({ size }), className)}
        {...props}
      >
        <ol className="flex items-center flex-wrap gap-1">
          {filteredItems.map((child, index) => (
            <li key={index} className="flex items-center gap-1">
              {child}
              {index < filteredItems.length - 1 && (
                <span className="text-gray-400 mx-1" aria-hidden="true">
                  {separator}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    );
  }
);

Breadcrumb.displayName = 'Breadcrumb';

// Breadcrumb Item
const breadcrumbItemVariants = cva(
  ['transition-colors'],
  {
    variants: {
      current: {
        true: 'text-gray-900 font-medium pointer-events-none',
        false: 'text-gray-500 hover:text-gray-700',
      },
    },
    defaultVariants: {
      current: false,
    },
  }
);

export interface BreadcrumbItemProps
  extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof breadcrumbItemVariants> {
  /**
   * Link href (if not current)
   */
  href?: string;

  /**
   * Is this the current page?
   */
  current?: boolean;

  /**
   * Icon to show before text
   */
  icon?: React.ReactNode;
}

export const BreadcrumbItem = forwardRef<HTMLElement, BreadcrumbItemProps>(
  ({ className, current, href, icon, children, ...props }, ref) => {
    const content = (
      <>
        {icon && <span className="mr-1.5">{icon}</span>}
        {children}
      </>
    );

    if (current || !href) {
      return (
        <span
          ref={ref as any}
          className={cn(breadcrumbItemVariants({ current: true }), className)}
          aria-current={current ? 'page' : undefined}
          {...(props as HTMLAttributes<HTMLSpanElement>)}
        >
          {content}
        </span>
      );
    }

    return (
      <a
        ref={ref as any}
        href={href}
        className={cn(
          breadcrumbItemVariants({ current: false }),
          'inline-flex items-center',
          className
        )}
        {...(props as HTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </a>
    );
  }
);

BreadcrumbItem.displayName = 'BreadcrumbItem';
