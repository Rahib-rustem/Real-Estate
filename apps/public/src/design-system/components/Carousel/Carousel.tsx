import { useState, useRef, useCallback, useEffect, Children, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Carousel Component
 *
 * A high-performance, accessible carousel with touch support, autoplay,
 * and multiple navigation options.
 *
 * @example
 * <Carousel>
 *   <Carousel.Slide>Slide 1</Carousel.Slide>
 *   <Carousel.Slide>Slide 2</Carousel.Slide>
 * </Carousel>
 *
 * @example
 * // With autoplay
 * <Carousel autoplay interval={5000}>
 *   {slides.map(slide => <Carousel.Slide key={slide.id}>{slide.content}</Carousel.Slide>)}
 * </Carousel>
 */

const carouselVariants = cva('relative overflow-hidden', {
  variants: {
    variant: {
      default: '',
      bordered: 'border border-gray-200 rounded-lg',
      elevated: 'shadow-lg rounded-lg',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const navigationVariants = cva(
  [
    'absolute top-1/2 -translate-y-1/2 z-10',
    'flex items-center justify-center',
    'rounded-full bg-white/90 backdrop-blur-sm shadow-md',
    'text-gray-700 hover:bg-white hover:text-gray-900',
    'transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ],
  {
    variants: {
      size: {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12',
      },
      position: {
        left: 'left-2',
        right: 'right-2',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

const dotVariants = cva(
  [
    'rounded-full transition-all duration-300',
    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
  ],
  {
    variants: {
      active: {
        true: 'bg-primary-600 w-6',
        false: 'bg-gray-300 hover:bg-gray-400 w-2',
      },
      size: {
        sm: 'h-1.5',
        md: 'h-2',
        lg: 'h-2.5',
      },
    },
    defaultVariants: {
      active: false,
      size: 'md',
    },
  }
);

export interface CarouselProps extends VariantProps<typeof carouselVariants> {
  children: ReactNode;
  className?: string;
  /** Number of slides to show at once */
  slidesToShow?: number;
  /** Gap between slides in pixels */
  gap?: number;
  /** Enable autoplay */
  autoplay?: boolean;
  /** Autoplay interval in ms */
  interval?: number;
  /** Pause autoplay on hover */
  pauseOnHover?: boolean;
  /** Show navigation arrows */
  showArrows?: boolean;
  /** Show dot indicators */
  showDots?: boolean;
  /** Enable infinite loop */
  loop?: boolean;
  /** Enable touch/swipe */
  enableTouch?: boolean;
  /** Initial slide index */
  initialSlide?: number;
  /** Callback when slide changes */
  onSlideChange?: (index: number) => void;
  /** Responsive breakpoints */
  breakpoints?: {
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
}

interface SlideProps {
  children: ReactNode;
  className?: string;
}

const Slide = ({ children, className }: SlideProps) => (
  <div className={cn('flex-shrink-0 w-full', className)}>{children}</div>
);

export const Carousel = ({
  children,
  className,
  variant,
  slidesToShow = 1,
  gap = 16,
  autoplay = false,
  interval = 5000,
  pauseOnHover = true,
  showArrows = true,
  showDots = true,
  loop = false,
  enableTouch = true,
  initialSlide = 0,
  onSlideChange,
  breakpoints,
}: CarouselProps) => {
  const slides = Children.toArray(children);
  const totalSlides = slides.length;
  const [currentIndex, setCurrentIndex] = useState(initialSlide);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [currentSlidesToShow, setCurrentSlidesToShow] = useState(slidesToShow);
  const containerRef = useRef<HTMLDivElement>(null);
  const autoplayRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate max index
  const maxIndex = Math.max(0, totalSlides - currentSlidesToShow);

  // Handle responsive breakpoints
  useEffect(() => {
    if (!breakpoints) return;

    const handleResize = () => {
      const width = window.innerWidth;
      if (width >= 1280 && breakpoints.xl) {
        setCurrentSlidesToShow(breakpoints.xl);
      } else if (width >= 1024 && breakpoints.lg) {
        setCurrentSlidesToShow(breakpoints.lg);
      } else if (width >= 768 && breakpoints.md) {
        setCurrentSlidesToShow(breakpoints.md);
      } else if (width >= 640 && breakpoints.sm) {
        setCurrentSlidesToShow(breakpoints.sm);
      } else {
        setCurrentSlidesToShow(slidesToShow);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoints, slidesToShow]);

  // Navigate to slide
  const goToSlide = useCallback(
    (index: number) => {
      let newIndex = index;
      if (loop) {
        if (index < 0) newIndex = maxIndex;
        else if (index > maxIndex) newIndex = 0;
      } else {
        newIndex = Math.max(0, Math.min(index, maxIndex));
      }
      setCurrentIndex(newIndex);
      onSlideChange?.(newIndex);
    },
    [loop, maxIndex, onSlideChange]
  );

  const goNext = useCallback(() => goToSlide(currentIndex + 1), [currentIndex, goToSlide]);
  const goPrev = useCallback(() => goToSlide(currentIndex - 1), [currentIndex, goToSlide]);

  // Autoplay logic
  useEffect(() => {
    if (autoplay && !isPaused && totalSlides > currentSlidesToShow) {
      autoplayRef.current = setInterval(goNext, interval);
    }
    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current);
    };
  }, [autoplay, isPaused, interval, goNext, totalSlides, currentSlidesToShow]);

  // Touch handling
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!enableTouch) return;
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!enableTouch) return;
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!enableTouch || !touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const minSwipeDistance = 50;

    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0) goNext();
      else goPrev();
    }

    setTouchStart(0);
    setTouchEnd(0);
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goPrev();
    else if (e.key === 'ArrowRight') goNext();
  };

  const slideWidth = `calc((100% - ${gap * (currentSlidesToShow - 1)}px) / ${currentSlidesToShow})`;
  const translateX = `calc(-${currentIndex} * (${slideWidth} + ${gap}px))`;

  const canGoPrev = loop || currentIndex > 0;
  const canGoNext = loop || currentIndex < maxIndex;

  return (
    <div
      ref={containerRef}
      className={cn(carouselVariants({ variant }), className)}
      onMouseEnter={() => pauseOnHover && setIsPaused(true)}
      onMouseLeave={() => pauseOnHover && setIsPaused(false)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Image carousel"
    >
      {/* Slides Container */}
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(${translateX})`, gap: `${gap}px` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        aria-live="polite"
      >
        {slides.map((slide, index) => (
          <div
            key={index}
            className="flex-shrink-0"
            style={{ width: slideWidth }}
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${index + 1} of ${totalSlides}`}
          >
            {slide}
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      {showArrows && totalSlides > currentSlidesToShow && (
        <>
          <button
            onClick={goPrev}
            disabled={!canGoPrev}
            className={navigationVariants({ position: 'left' })}
            aria-label="Previous slide"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={goNext}
            disabled={!canGoNext}
            className={navigationVariants({ position: 'right' })}
            aria-label="Next slide"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Dot Indicators */}
      {showDots && totalSlides > currentSlidesToShow && (
        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2"
          role="tablist"
          aria-label="Slide navigation"
        >
          {Array.from({ length: maxIndex + 1 }).map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={dotVariants({ active: index === currentIndex })}
              role="tab"
              aria-selected={index === currentIndex}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

Carousel.Slide = Slide;
Carousel.displayName = 'Carousel';
