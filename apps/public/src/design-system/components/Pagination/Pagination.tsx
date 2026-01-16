import { forwardRef, HTMLAttributes, useMemo } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Pagination Component
 *
 * A flexible pagination component with page numbers and navigation.
 *
 * @example
 * <Pagination
 *   currentPage={1}
 *   totalPages={10}
 *   onPageChange={(page) => setPage(page)}
 * />
 *
 * @example
 * // With custom siblings
 * <Pagination
 *   currentPage={5}
 *   totalPages={20}
 *   siblings={2}
 *   onPageChange={handlePageChange}
 * />
 */

const paginationVariants = cva(['flex items-center gap-1'], {
  variants: {
    size: {
      sm: '',
      md: '',
      lg: '',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center',
    'font-medium rounded-lg transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
    'disabled:opacity-50 disabled:pointer-events-none',
  ],
  {
    variants: {
      size: {
        sm: 'h-8 min-w-8 px-2 text-sm',
        md: 'h-10 min-w-10 px-3 text-base',
        lg: 'h-12 min-w-12 px-4 text-lg',
      },
      variant: {
        default: 'text-gray-600 hover:bg-gray-100',
        active: 'bg-primary-600 text-white hover:bg-primary-700',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  }
);

export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>,
    VariantProps<typeof paginationVariants> {
  /**
   * Current active page (1-indexed)
   */
  currentPage: number;

  /**
   * Total number of pages
   */
  totalPages: number;

  /**
   * Callback when page changes
   */
  onPageChange: (page: number) => void;

  /**
   * Number of siblings on each side of current page
   * @default 1
   */
  siblings?: number;

  /**
   * Show first/last page buttons
   * @default true
   */
  showFirstLast?: boolean;

  /**
   * Show prev/next buttons
   * @default true
   */
  showPrevNext?: boolean;

  /**
   * Disabled state
   */
  disabled?: boolean;
}

const DOTS = '...';

function range(start: number, end: number): number[] {
  const length = end - start + 1;
  return Array.from({ length }, (_, i) => start + i);
}

export const Pagination = forwardRef<HTMLDivElement, PaginationProps>(
  (
    {
      className,
      currentPage,
      totalPages,
      onPageChange,
      siblings = 1,
      showFirstLast = true,
      showPrevNext = true,
      disabled = false,
      size = 'md',
      ...props
    },
    ref
  ) => {
    const paginationRange = useMemo(() => {
      const totalPageNumbers = siblings * 2 + 5; // siblings + first + last + current + 2 dots

      if (totalPageNumbers >= totalPages) {
        return range(1, totalPages);
      }

      const leftSiblingIndex = Math.max(currentPage - siblings, 1);
      const rightSiblingIndex = Math.min(currentPage + siblings, totalPages);

      const shouldShowLeftDots = leftSiblingIndex > 2;
      const shouldShowRightDots = rightSiblingIndex < totalPages - 1;

      if (!shouldShowLeftDots && shouldShowRightDots) {
        const leftItemCount = 3 + 2 * siblings;
        const leftRange = range(1, leftItemCount);
        return [...leftRange, DOTS, totalPages];
      }

      if (shouldShowLeftDots && !shouldShowRightDots) {
        const rightItemCount = 3 + 2 * siblings;
        const rightRange = range(totalPages - rightItemCount + 1, totalPages);
        return [1, DOTS, ...rightRange];
      }

      if (shouldShowLeftDots && shouldShowRightDots) {
        const middleRange = range(leftSiblingIndex, rightSiblingIndex);
        return [1, DOTS, ...middleRange, DOTS, totalPages];
      }

      return range(1, totalPages);
    }, [currentPage, totalPages, siblings]);

    const handlePageClick = (page: number) => {
      if (page < 1 || page > totalPages || page === currentPage) return;
      onPageChange(page);
    };

    if (totalPages <= 1) return null;

    return (
      <nav
        ref={ref}
        className={cn(paginationVariants({ size }), className)}
        aria-label="Pagination"
        {...props}
      >
        {showFirstLast && (
          <button
            type="button"
            className={buttonVariants({ size, variant: 'default' })}
            onClick={() => handlePageClick(1)}
            disabled={disabled || currentPage === 1}
            aria-label="First page"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        )}

        {showPrevNext && (
          <button
            type="button"
            className={buttonVariants({ size, variant: 'default' })}
            onClick={() => handlePageClick(currentPage - 1)}
            disabled={disabled || currentPage === 1}
            aria-label="Previous page"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {paginationRange.map((pageNumber, index) => {
          if (pageNumber === DOTS) {
            return (
              <span
                key={`dots-${index}`}
                className={cn(buttonVariants({ size, variant: 'default' }), 'pointer-events-none')}
              >
                {DOTS}
              </span>
            );
          }

          return (
            <button
              key={pageNumber}
              type="button"
              className={buttonVariants({
                size,
                variant: pageNumber === currentPage ? 'active' : 'default',
              })}
              onClick={() => handlePageClick(pageNumber as number)}
              disabled={disabled}
              aria-label={`Page ${pageNumber}`}
              aria-current={pageNumber === currentPage ? 'page' : undefined}
            >
              {pageNumber}
            </button>
          );
        })}

        {showPrevNext && (
          <button
            type="button"
            className={buttonVariants({ size, variant: 'default' })}
            onClick={() => handlePageClick(currentPage + 1)}
            disabled={disabled || currentPage === totalPages}
            aria-label="Next page"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {showFirstLast && (
          <button
            type="button"
            className={buttonVariants({ size, variant: 'default' })}
            onClick={() => handlePageClick(totalPages)}
            disabled={disabled || currentPage === totalPages}
            aria-label="Last page"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </nav>
    );
  }
);

Pagination.displayName = 'Pagination';
