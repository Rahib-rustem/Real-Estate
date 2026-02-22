import { forwardRef, HTMLAttributes, useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';
import { OptimizedImage } from '@/shared/components/OptimizedImage';

/**
 * Avatar Component
 *
 * Display user or entity avatars with fallback support.
 *
 * @example
 * // Image avatar
 * <Avatar src="/user.jpg" alt="John Doe" size="md" />
 *
 * @example
 * // Avatar with fallback
 * <Avatar fallback="JD" size="lg" />
 *
 * @example
 * // Avatar group
 * <AvatarGroup max={3}>
 *   <Avatar src="/user1.jpg" />
 *   <Avatar src="/user2.jpg" />
 *   <Avatar src="/user3.jpg" />
 *   <Avatar src="/user4.jpg" />
 * </AvatarGroup>
 */

const avatarVariants = cva(
  [
    'relative inline-flex items-center justify-center overflow-hidden rounded-full',
    'bg-gray-200 text-gray-600',
    'font-medium select-none',
    'ring-2 ring-white',
  ],
  {
    variants: {
      size: {
        xs: 'w-6 h-6 text-xs',
        sm: 'w-8 h-8 text-sm',
        md: 'w-10 h-10 text-base',
        lg: 'w-12 h-12 text-lg',
        xl: 'w-16 h-16 text-xl',
        '2xl': 'w-20 h-20 text-2xl',
      },
      variant: {
        default: 'bg-gray-200 text-gray-600',
        primary: 'bg-primary-100 text-primary-700',
        success: 'bg-success-100 text-success-700',
        warning: 'bg-warning-100 text-warning-700',
        error: 'bg-error-100 text-error-700',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
);

export interface AvatarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    VariantProps<typeof avatarVariants> {
  /**
   * Image source URL
   */
  src?: string;

  /**
   * Alt text for image
   */
  alt?: string;

  /**
   * Fallback text (usually initials)
   */
  fallback?: string;

  /**
   * Show online status indicator
   */
  status?: 'online' | 'offline' | 'busy' | 'away';
}

const statusColors = {
  online: 'bg-success-500',
  offline: 'bg-gray-400',
  busy: 'bg-error-500',
  away: 'bg-warning-500',
};

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      className,
      size,
      variant,
      src,
      alt,
      fallback,
      status,
      ...props
    },
    ref
  ) => {
    const [imageError, setImageError] = useState(false);

    const showFallback = !src || imageError;

    const statusSizeClasses = {
      xs: 'w-1.5 h-1.5 border',
      sm: 'w-2 h-2 border',
      md: 'w-2.5 h-2.5 border-2',
      lg: 'w-3 h-3 border-2',
      xl: 'w-4 h-4 border-2',
      '2xl': 'w-5 h-5 border-2',
    };

    return (
      <div
        ref={ref}
        className={cn(avatarVariants({ size, variant }), className)}
        {...props}
      >
        {!showFallback && src ? (
          <OptimizedImage
            src={src}
            alt={alt || 'Avatar'}
            fill
            className="object-cover"
            onError={() => setImageError(true)}
          />
        ) : fallback ? (
          <span>{fallback}</span>
        ) : (
          <svg
            className="w-3/5 h-3/5 text-gray-400"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}

        {status && (
          <span
            className={cn(
              'absolute bottom-0 right-0 rounded-full border-white',
              statusColors[status],
              statusSizeClasses[size || 'md']
            )}
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

/**
 * AvatarGroup Component
 *
 * Display multiple avatars in a stacked group.
 */
export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Maximum avatars to display before showing count
   */
  max?: number;

  /**
   * Size of all avatars in group
   */
  size?: AvatarProps['size'];

  /**
   * Avatar children
   */
  children: React.ReactNode;
}

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(
  ({ className, max = 5, size = 'md', children, ...props }, ref) => {
    const childArray = React.Children.toArray(children);
    const visibleAvatars = childArray.slice(0, max);
    const remainingCount = childArray.length - max;

    return (
      <div
        ref={ref}
        className={cn('flex -space-x-2', className)}
        {...props}
      >
        {visibleAvatars.map((child, index) => {
          if (React.isValidElement<AvatarProps>(child)) {
            return React.cloneElement(child, {
              key: index,
              size,
              className: cn(child.props.className, 'hover:z-10'),
            });
          }
          return child;
        })}

        {remainingCount > 0 && (
          <div
            className={cn(
              avatarVariants({ size, variant: 'default' }),
              'font-semibold'
            )}
          >
            +{remainingCount}
          </div>
        )}
      </div>
    );
  }
);

import React from 'react';

AvatarGroup.displayName = 'AvatarGroup';
