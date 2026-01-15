import { HTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Card Component
 *
 * A versatile container component for grouping related content.
 * Supports multiple variants, padding options, and interactive states.
 *
 * @example
 * // Basic card
 * <Card>
 *   <CardHeader>
 *     <h3>Card Title</h3>
 *   </CardHeader>
 *   <CardBody>
 *     <p>Card content goes here</p>
 *   </CardBody>
 * </Card>
 *
 * @example
 * // Interactive card with hover
 * <Card variant="elevated" hover onClick={handleClick}>
 *   Content
 * </Card>
 */

const cardVariants = cva(
  [
    'rounded-lg overflow-hidden',
    'transition-all duration-200',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-white',
          'border border-gray-200',
        ],
        elevated: [
          'bg-white',
          'shadow-card',
        ],
        outlined: [
          'bg-white',
          'border-2 border-gray-300',
        ],
        ghost: [
          'bg-transparent',
        ],
      },
      padding: {
        none: '',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      hover: {
        true: 'hover:shadow-card-hover cursor-pointer',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'elevated',
        hover: true,
        className: 'hover:shadow-lg',
      },
    ],
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      hover: false,
    },
  }
);

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, hover, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(cardVariants({ variant, padding, hover }), className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

/**
 * CardHeader Component
 *
 * Top section of a card, typically for titles and actions.
 */
export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('px-6 py-4 border-b border-gray-200', className)}
      {...props}
    >
      {children}
    </div>
  )
);

CardHeader.displayName = 'CardHeader';

/**
 * CardBody Component
 *
 * Main content section of a card.
 */
export const CardBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('px-6 py-4', className)}
      {...props}
    >
      {children}
    </div>
  )
);

CardBody.displayName = 'CardBody';

/**
 * CardFooter Component
 *
 * Bottom section of a card, typically for actions or metadata.
 */
export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('px-6 py-4 border-t border-gray-200 bg-gray-50', className)}
      {...props}
    >
      {children}
    </div>
  )
);

CardFooter.displayName = 'CardFooter';
