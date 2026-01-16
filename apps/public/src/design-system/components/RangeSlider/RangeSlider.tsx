import { useState, useRef, useCallback, useEffect, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * RangeSlider Component
 *
 * A dual-handle range slider for selecting a range of values.
 * Perfect for price ranges, area filters, etc.
 *
 * @example
 * <RangeSlider
 *   min={0}
 *   max={1000000}
 *   value={[50000, 500000]}
 *   onChange={(values) => setRange(values)}
 *   formatValue={(v) => `₼${v.toLocaleString()}`}
 * />
 */

const trackVariants = cva('relative w-full rounded-full', {
  variants: {
    size: {
      sm: 'h-1',
      md: 'h-2',
      lg: 'h-3',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

const thumbVariants = cva(
  [
    'absolute top-1/2 -translate-y-1/2 -translate-x-1/2',
    'rounded-full bg-white border-2 border-primary-600',
    'shadow-md cursor-grab active:cursor-grabbing',
    'transition-shadow duration-150',
    'hover:shadow-lg hover:border-primary-700',
    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
    'z-10',
  ],
  {
    variants: {
      size: {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-6 h-6',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

export interface RangeSliderProps extends VariantProps<typeof trackVariants> {
  /** Minimum value */
  min: number;
  /** Maximum value */
  max: number;
  /** Current range [min, max] */
  value?: [number, number];
  /** Default value for uncontrolled usage */
  defaultValue?: [number, number];
  /** Step increment */
  step?: number;
  /** Callback when value changes */
  onChange?: (value: [number, number]) => void;
  /** Callback when drag ends */
  onChangeEnd?: (value: [number, number]) => void;
  /** Format value for display */
  formatValue?: (value: number) => string;
  /** Show value labels */
  showLabels?: boolean;
  /** Show min/max labels */
  showMinMax?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Custom className */
  className?: string;
  /** Label for accessibility */
  ariaLabel?: string;
  /** Label text */
  label?: string;
}

export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(
  (
    {
      min,
      max,
      value,
      defaultValue = [min, max],
      step = 1,
      onChange,
      onChangeEnd,
      formatValue = (v) => v.toString(),
      showLabels = true,
      showMinMax = false,
      disabled = false,
      className,
      size = 'md',
      ariaLabel,
      label,
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState<[number, number]>(value || defaultValue);
    const [isDragging, setIsDragging] = useState<'min' | 'max' | null>(null);
    const trackRef = useRef<HTMLDivElement>(null);

    const currentValue = value || internalValue;
    const [minVal, maxVal] = currentValue;

    // Sync with controlled value
    useEffect(() => {
      if (value) {
        setInternalValue(value);
      }
    }, [value]);

    // Calculate percentage position
    const getPercent = (val: number) => ((val - min) / (max - min)) * 100;

    // Get value from mouse/touch position
    const getValueFromPosition = useCallback(
      (clientX: number) => {
        if (!trackRef.current) return min;
        const rect = trackRef.current.getBoundingClientRect();
        const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const rawValue = min + percent * (max - min);
        return Math.round(rawValue / step) * step;
      },
      [min, max, step]
    );

    // Handle value change
    const handleValueChange = useCallback(
      (newMinVal: number, newMaxVal: number) => {
        const clampedMin = Math.max(min, Math.min(newMinVal, newMaxVal - step));
        const clampedMax = Math.min(max, Math.max(newMaxVal, newMinVal + step));
        const newValue: [number, number] = [clampedMin, clampedMax];

        setInternalValue(newValue);
        onChange?.(newValue);
      },
      [min, max, step, onChange]
    );

    // Mouse/Touch handlers
    const handleMouseDown = (handle: 'min' | 'max') => (e: React.MouseEvent | React.TouchEvent) => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(handle);
    };

    useEffect(() => {
      if (!isDragging) return;

      const handleMove = (e: MouseEvent | TouchEvent) => {
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const newValue = getValueFromPosition(clientX);

        if (isDragging === 'min') {
          handleValueChange(newValue, maxVal);
        } else {
          handleValueChange(minVal, newValue);
        }
      };

      const handleEnd = () => {
        setIsDragging(null);
        onChangeEnd?.(currentValue);
      };

      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleEnd);

      return () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleEnd);
        window.removeEventListener('touchmove', handleMove);
        window.removeEventListener('touchend', handleEnd);
      };
    }, [isDragging, minVal, maxVal, getValueFromPosition, handleValueChange, onChangeEnd, currentValue]);

    // Keyboard handlers
    const handleKeyDown = (handle: 'min' | 'max') => (e: React.KeyboardEvent) => {
      if (disabled) return;

      const currentVal = handle === 'min' ? minVal : maxVal;
      let newVal = currentVal;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          newVal = Math.min(currentVal + step, max);
          break;
        case 'ArrowLeft':
        case 'ArrowDown':
          newVal = Math.max(currentVal - step, min);
          break;
        case 'Home':
          newVal = min;
          break;
        case 'End':
          newVal = max;
          break;
        default:
          return;
      }

      e.preventDefault();
      if (handle === 'min') {
        handleValueChange(newVal, maxVal);
      } else {
        handleValueChange(minVal, newVal);
      }
    };

    const minPercent = getPercent(minVal);
    const maxPercent = getPercent(maxVal);

    return (
      <div ref={ref} className={cn('w-full', disabled && 'opacity-50', className)}>
        {/* Label */}
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-3">{label}</label>
        )}

        {/* Value Labels */}
        {showLabels && (
          <div className="flex justify-between mb-3">
            <span className="text-sm font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded">
              {formatValue(minVal)}
            </span>
            <span className="text-sm font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded">
              {formatValue(maxVal)}
            </span>
          </div>
        )}

        {/* Track */}
        <div
          ref={trackRef}
          className={cn(trackVariants({ size }), 'bg-gray-200')}
          role="group"
          aria-label={ariaLabel || 'Range slider'}
        >
          {/* Active Range */}
          <div
            className={cn(trackVariants({ size }), 'absolute bg-primary-600')}
            style={{
              left: `${minPercent}%`,
              width: `${maxPercent - minPercent}%`,
            }}
          />

          {/* Min Thumb */}
          <div
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-valuemin={min}
            aria-valuemax={maxVal - step}
            aria-valuenow={minVal}
            aria-valuetext={formatValue(minVal)}
            aria-label="Minimum value"
            className={thumbVariants({ size })}
            style={{ left: `${minPercent}%` }}
            onMouseDown={handleMouseDown('min')}
            onTouchStart={handleMouseDown('min')}
            onKeyDown={handleKeyDown('min')}
          />

          {/* Max Thumb */}
          <div
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-valuemin={minVal + step}
            aria-valuemax={max}
            aria-valuenow={maxVal}
            aria-valuetext={formatValue(maxVal)}
            aria-label="Maximum value"
            className={thumbVariants({ size })}
            style={{ left: `${maxPercent}%` }}
            onMouseDown={handleMouseDown('max')}
            onTouchStart={handleMouseDown('max')}
            onKeyDown={handleKeyDown('max')}
          />
        </div>

        {/* Min/Max Labels */}
        {showMinMax && (
          <div className="flex justify-between mt-2">
            <span className="text-xs text-gray-500">{formatValue(min)}</span>
            <span className="text-xs text-gray-500">{formatValue(max)}</span>
          </div>
        )}
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';
