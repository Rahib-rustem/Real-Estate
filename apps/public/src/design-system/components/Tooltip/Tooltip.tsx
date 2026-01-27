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
    'absolute z-50 px-2 py-1.5',
    'bg-gray-900 text-white rounded-md',
    'shadow-lg pointer-events-none',
    'transform transition-all duration-150',
    'min-w-max',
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
      textSize: {
        xs: 'text-xs',
        sm: 'text-sm',
        base: 'text-base',
      },
      wrap: {
        true: 'whitespace-normal break-words',
        false: 'whitespace-nowrap',
      },
    },
    defaultVariants: {
      side: 'top',
      isVisible: false,
      textSize: 'xs',
      wrap: false,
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
   * Text size
   * @default 'xs'
   */
  textSize?: 'xs' | 'sm' | 'base';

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
   * Allow text wrapping for longer content
   * @default false
   */
  wrap?: boolean;

  /**
   * Max width of tooltip
   * @default 'max-w-xs'
   */
  maxWidth?: string;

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
  textSize = 'xs',
  delayShow = 200,
  delayHide = 0,
  disabled = false,
  showArrow = true,
  wrap = false,
  maxWidth = 'max-w-xs',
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

  // Use portal for tooltip to avoid overflow clipping
  const [tooltipPosition, setTooltipPosition] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (isVisible && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;
      
      let top = 0;
      let left = 0;
      
      switch (side) {
        case 'top':
          top = rect.top + scrollY - 10; // 10px offset
          left = rect.left + scrollX + rect.width / 2;
          break;
        case 'bottom':
          top = rect.bottom + scrollY + 10;
          left = rect.left + scrollX + rect.width / 2;
          break;
        case 'left':
          top = rect.top + scrollY + rect.height / 2;
          left = rect.left + scrollX - 10;
          break;
        case 'right':
          top = rect.top + scrollY + rect.height / 2;
          left = rect.right + scrollX + 10;
          break;
      }
      
      setTooltipPosition({ top, left });
    } else {
      setTooltipPosition(null);
    }
  }, [isVisible, side]);

  return (
    <>
      <div className="relative inline-block">
        {trigger}
      </div>
      {isVisible && tooltipPosition && (
        <div
          id="tooltip"
          role="tooltip"
          className={cn(
            tooltipVariants({ side, isVisible, textSize, wrap }),
            wrap && maxWidth,
            'fixed', // Use fixed to position relative to viewport
            className
          )}
          style={{
            top: `${tooltipPosition.top}px`,
            left: `${tooltipPosition.left}px`,
            transform: side === 'top' || side === 'bottom' 
              ? 'translate(-50%, 0)' 
              : side === 'left' || side === 'right'
              ? 'translate(0, -50%)'
              : 'translate(-50%, 0)',
            zIndex: 9999,
          }}
        >
          {content}
          {showArrow && <div className={arrowVariants({ side })} />}
        </div>
      )}
    </>
  );
};

import React from 'react';

Tooltip.displayName = 'Tooltip';
