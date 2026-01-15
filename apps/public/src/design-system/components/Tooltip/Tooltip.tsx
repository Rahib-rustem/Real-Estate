import { useState, useRef, useEffect, forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Tooltip Component
 *
 * Display contextual information on hover/focus.
 *
 * @example
 * // Basic tooltip
 * <Tooltip content="This is a tooltip">
 *   <button>Hover me</button>
 * </Tooltip>
 *
 * @example
 * // Different positions
 * <Tooltip content="Top tooltip" side="top">...</Tooltip>
 * <Tooltip content="Bottom tooltip" side="bottom">...</Tooltip>
 */

const tooltipVariants = cva(
  [
    'absolute z-50 px-3 py-2 text-sm',
    'bg-gray-900 text-white rounded-lg',
    'shadow-lg pointer-events-none',
    'transform transition-all duration-150',
    'max-w-xs',
  ],
  {
    variants: {
      side: {
        top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
        bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
        left: 'right-full top-1/2 -translate-y-1/2 mr-2',
        right: 'left-full top-1/2 -translate-y-1/2 ml-2',
      },
      isVisible: {
        true: 'opacity-100 scale-100',
        false: 'opacity-0 scale-95',
      },
    },
    defaultVariants: {
      side: 'top',
      isVisible: false,
    },
  }
);

// Arrow styles based on side
const arrowVariants = cva(
  ['absolute w-2 h-2 bg-gray-900 rotate-45'],
  {
    variants: {
      side: {
        top: 'top-full left-1/2 -translate-x-1/2 -mt-1',
        bottom: 'bottom-full left-1/2 -translate-x-1/2 -mb-1',
        left: 'left-full top-1/2 -translate-y-1/2 -ml-1',
        right: 'right-full top-1/2 -translate-y-1/2 -mr-1',
      },
    },
    defaultVariants: {
      side: 'top',
    },
  }
);

export interface TooltipProps {
  /**
   * Tooltip content
   */
  content: React.ReactNode;

  /**
   * Tooltip position
   * @default 'top'
   */
  side?: 'top' | 'bottom' | 'left' | 'right';

  /**
   * Delay before showing (ms)
   * @default 200
   */
  delayShow?: number;

  /**
   * Delay before hiding (ms)
   * @default 0
   */
  delayHide?: number;

  /**
   * Whether tooltip is disabled
   */
  disabled?: boolean;

  /**
   * Show arrow
   * @default true
   */
  showArrow?: boolean;

  /**
   * Trigger element
   */
  children: React.ReactElement;

  /**
   * Custom className for tooltip
   */
  className?: string;
}

export const Tooltip = ({
  content,
  side = 'top',
  delayShow = 200,
  delayHide = 0,
  disabled = false,
  showArrow = true,
  children,
  className,
}: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const triggerRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (disabled) return;
    timeoutRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delayShow);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, delayHide);
  };

  const handleFocus = () => {
    if (disabled) return;
    setIsVisible(true);
  };

  const handleBlur = () => {
    setIsVisible(false);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Clone the child with event handlers
  const child = children as React.ReactElement<any>;

  const trigger = React.cloneElement(child, {
    ref: triggerRef,
    onMouseEnter: (e: React.MouseEvent) => {
      child.props.onMouseEnter?.(e);
      handleMouseEnter();
    },
    onMouseLeave: (e: React.MouseEvent) => {
      child.props.onMouseLeave?.(e);
      handleMouseLeave();
    },
    onFocus: (e: React.FocusEvent) => {
      child.props.onFocus?.(e);
      handleFocus();
    },
    onBlur: (e: React.FocusEvent) => {
      child.props.onBlur?.(e);
      handleBlur();
    },
    'aria-describedby': isVisible ? 'tooltip' : undefined,
  });

  return (
    <div className="relative inline-block">
      {trigger}
      <div
        id="tooltip"
        role="tooltip"
        className={cn(tooltipVariants({ side, isVisible }), className)}
      >
        {content}
        {showArrow && <div className={arrowVariants({ side })} />}
      </div>
    </div>
  );
};

import React from 'react';

Tooltip.displayName = 'Tooltip';
