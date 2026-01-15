'use client';

import { ReactNode, useRef, useState, useEffect } from 'react';

interface CarouselProps {
  children: ReactNode;
  title: string;
  viewMoreLink?: string;
  viewMoreText?: string;
  sectionType?: 'vip' | 'premium' | 'marked' | 'default'; // NEW: Section accent colors
  itemsPerView?: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
}

export function Carousel({
  children,
  title,
  viewMoreLink,
  viewMoreText = 'Daha çox',
  sectionType = 'default', // NEW: Default to standard styling
  itemsPerView = { mobile: 1, tablet: 2, desktop: 4 },
}: CarouselProps) {
  // Gradient accent colors based on section type
  const getSectionColors = () => {
    switch (sectionType) {
      case 'vip':
        return {
          titleGradient: 'bg-gradient-to-r from-vip-start to-vip-end bg-clip-text text-transparent',
          accentBar: 'bg-gradient-vip',
          linkColor: 'text-vip-text hover:text-vip-start',
        };
      case 'premium':
        return {
          titleGradient: 'bg-gradient-to-r from-premium-start to-premium-end bg-clip-text text-transparent',
          accentBar: 'bg-gradient-premium',
          linkColor: 'text-premium-text hover:text-premium-start',
        };
      case 'marked':
        return {
          titleGradient: 'bg-gradient-to-r from-marked-start to-marked-end bg-clip-text text-transparent',
          accentBar: 'bg-gradient-marked',
          linkColor: 'text-marked-text hover:text-marked-start',
        };
      default:
        return {
          titleGradient: 'text-gray-900',
          accentBar: 'bg-primary-500',
          linkColor: 'text-blue-600 hover:text-blue-700',
        };
    }
  };

  const colors = getSectionColors();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [children]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = scrollContainerRef.current.clientWidth * 0.8;
      const targetScroll =
        direction === 'left'
          ? scrollContainerRef.current.scrollLeft - scrollAmount
          : scrollContainerRef.current.scrollLeft + scrollAmount;

      scrollContainerRef.current.scrollTo({
        left: targetScroll,
        behavior: 'smooth',
      });

      // Update scroll state after animation
      setTimeout(checkScroll, 300);
    }
  };

  return (
    <section className="py-8 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className={`text-3xl font-bold ${colors.titleGradient}`}>{title}</h2>
            {viewMoreLink && (
              <a
                href={viewMoreLink}
                className={`${colors.linkColor} font-semibold text-sm flex items-center gap-1 transition-colors`}
              >
                {viewMoreText}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </a>
            )}
          </div>
          {/* Gradient accent bar for promoted sections */}
          {sectionType !== 'default' && (
            <div className={`h-1 w-20 rounded-full ${colors.accentBar}`} />
          )}
        </div>

        {/* Carousel Container */}
        <div className="relative group">
          {/* Left Arrow */}
          {canScrollLeft && (
            <button
              onClick={() => scroll('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Scroll left"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Scrollable Content */}
          <div
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {children}
          </div>

          {/* Right Arrow */}
          {canScrollRight && (
            <button
              onClick={() => scroll('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Scroll right"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
