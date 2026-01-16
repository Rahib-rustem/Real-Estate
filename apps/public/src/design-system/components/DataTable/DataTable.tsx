import { useState, useMemo, forwardRef, HTMLAttributes, useCallback } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';
import { Skeleton } from '../Loading';
import { Checkbox } from '../Checkbox';

/**
 * DataTable Component
 *
 * A powerful, accessible data table with sorting, selection, and pagination.
 *
 * @example
 * const columns = [
 *   { key: 'name', header: 'Name', sortable: true },
 *   { key: 'email', header: 'Email' },
 *   { key: 'actions', header: '', render: (row) => <Button>Edit</Button> }
 * ];
 *
 * <DataTable
 *   data={users}
 *   columns={columns}
 *   onRowClick={(row) => console.log(row)}
 * />
 */

export interface Column<T> {
  /**
   * Unique key for the column (used for data access)
   */
  key: string;

  /**
   * Column header text
   */
  header: string;

  /**
   * Whether column is sortable
   */
  sortable?: boolean;

  /**
   * Column width (CSS value)
   */
  width?: string;

  /**
   * Custom render function for cell content
   */
  render?: (row: T, index: number) => React.ReactNode;

  /**
   * Text alignment
   */
  align?: 'left' | 'center' | 'right';

  /**
   * Whether column is sticky
   */
  sticky?: boolean;
}

export interface DataTableProps<T extends Record<string, any>> {
  /**
   * Table data array
   */
  data: T[];

  /**
   * Column definitions
   */
  columns: Column<T>[];

  /**
   * Unique key field for rows
   * @default 'id'
   */
  rowKey?: keyof T | ((row: T) => string | number);

  /**
   * Enable row selection
   */
  selectable?: boolean;

  /**
   * Selected row keys (controlled)
   */
  selectedKeys?: (string | number)[];

  /**
   * Callback when selection changes
   */
  onSelectionChange?: (keys: (string | number)[]) => void;

  /**
   * Row click handler
   */
  onRowClick?: (row: T, index: number) => void;

  /**
   * Loading state
   */
  isLoading?: boolean;

  /**
   * Number of skeleton rows when loading
   * @default 5
   */
  loadingRows?: number;

  /**
   * Empty state content
   */
  emptyState?: React.ReactNode;

  /**
   * Enable striped rows
   */
  striped?: boolean;

  /**
   * Enable hover effect on rows
   */
  hoverable?: boolean;

  /**
   * Table size variant
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Custom className
   */
  className?: string;

  /**
   * Sort state (controlled)
   */
  sortState?: { key: string; direction: 'asc' | 'desc' } | null;

  /**
   * Sort change handler
   */
  onSortChange?: (state: { key: string; direction: 'asc' | 'desc' } | null) => void;
}

const tableVariants = cva(['w-full border-collapse'], {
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

const cellPadding = {
  sm: 'px-3 py-2',
  md: 'px-4 py-3',
  lg: 'px-6 py-4',
};

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  rowKey = 'id',
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  onRowClick,
  isLoading = false,
  loadingRows = 5,
  emptyState,
  striped = false,
  hoverable = true,
  size = 'md',
  className,
  sortState,
  onSortChange,
}: DataTableProps<T>) {
  const [internalSort, setInternalSort] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);

  const currentSort = sortState !== undefined ? sortState : internalSort;

  const getRowKey = useCallback(
    (row: T, index: number): string | number => {
      if (typeof rowKey === 'function') {
        return rowKey(row);
      }
      return row[rowKey] ?? index;
    },
    [rowKey]
  );

  const handleSort = useCallback(
    (key: string) => {
      let newSort: { key: string; direction: 'asc' | 'desc' } | null;

      if (currentSort?.key === key) {
        if (currentSort.direction === 'asc') {
          newSort = { key, direction: 'desc' };
        } else {
          newSort = null;
        }
      } else {
        newSort = { key, direction: 'asc' };
      }

      if (onSortChange) {
        onSortChange(newSort);
      } else {
        setInternalSort(newSort);
      }
    },
    [currentSort, onSortChange]
  );

  const sortedData = useMemo(() => {
    if (!currentSort || sortState !== undefined) {
      return data;
    }

    return [...data].sort((a, b) => {
      const aVal = a[currentSort.key];
      const bVal = b[currentSort.key];

      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      const comparison = aVal < bVal ? -1 : 1;
      return currentSort.direction === 'asc' ? comparison : -comparison;
    });
  }, [data, currentSort, sortState]);

  const allSelected =
    data.length > 0 && selectedKeys.length === data.length;
  const someSelected = selectedKeys.length > 0 && !allSelected;

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(data.map((row, i) => getRowKey(row, i)));
    }
  }, [allSelected, data, getRowKey, onSelectionChange]);

  const handleSelectRow = useCallback(
    (key: string | number) => {
      if (selectedKeys.includes(key)) {
        onSelectionChange?.(selectedKeys.filter((k) => k !== key));
      } else {
        onSelectionChange?.([...selectedKeys, key]);
      }
    },
    [selectedKeys, onSelectionChange]
  );

  const alignClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-gray-200', className)}>
      <table className={tableVariants({ size })}>
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {selectable && (
              <th className={cn(cellPadding[size], 'w-12')}>
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={handleSelectAll}
                  aria-label="Select all rows"
                />
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                className={cn(
                  cellPadding[size],
                  'text-left text-xs font-semibold text-gray-600 uppercase tracking-wider',
                  column.align && alignClass[column.align],
                  column.sortable && 'cursor-pointer select-none hover:bg-gray-100',
                  column.sticky && 'sticky left-0 bg-gray-50 z-10'
                )}
                style={{ width: column.width }}
                onClick={() => column.sortable && handleSort(column.key)}
              >
                <div className="flex items-center gap-2">
                  <span>{column.header}</span>
                  {column.sortable && (
                    <span className="inline-flex flex-col">
                      <svg
                        className={cn(
                          'w-3 h-3 -mb-1',
                          currentSort?.key === column.key &&
                            currentSort.direction === 'asc'
                            ? 'text-primary-600'
                            : 'text-gray-300'
                        )}
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 5l7 7H5l7-7z" />
                      </svg>
                      <svg
                        className={cn(
                          'w-3 h-3 -mt-1',
                          currentSort?.key === column.key &&
                            currentSort.direction === 'desc'
                            ? 'text-primary-600'
                            : 'text-gray-300'
                        )}
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 19l-7-7h14l-7 7z" />
                      </svg>
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white divide-y divide-gray-200">
          {isLoading ? (
            Array.from({ length: loadingRows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {selectable && (
                  <td className={cellPadding[size]}>
                    <Skeleton className="h-4 w-4" />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className={cellPadding[size]}>
                    <Skeleton className="h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))
          ) : sortedData.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="py-12 text-center"
              >
                {emptyState || (
                  <div className="text-gray-500">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      />
                    </svg>
                    <p className="mt-2 text-sm">No data available</p>
                  </div>
                )}
              </td>
            </tr>
          ) : (
            sortedData.map((row, rowIndex) => {
              const key = getRowKey(row, rowIndex);
              const isSelected = selectedKeys.includes(key);

              return (
                <tr
                  key={key}
                  className={cn(
                    striped && rowIndex % 2 === 1 && 'bg-gray-50',
                    hoverable && 'hover:bg-gray-50 transition-colors',
                    onRowClick && 'cursor-pointer',
                    isSelected && 'bg-primary-50'
                  )}
                  onClick={() => onRowClick?.(row, rowIndex)}
                >
                  {selectable && (
                    <td
                      className={cellPadding[size]}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleSelectRow(key)}
                        aria-label={`Select row ${rowIndex + 1}`}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        cellPadding[size],
                        'text-sm text-gray-900',
                        column.align && alignClass[column.align],
                        column.sticky && 'sticky left-0 bg-white z-10'
                      )}
                    >
                      {column.render
                        ? column.render(row, rowIndex)
                        : row[column.key]}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

DataTable.displayName = 'DataTable';
