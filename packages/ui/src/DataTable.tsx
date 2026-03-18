import React, { useCallback, useMemo, useState } from 'react';
import { cn } from './cn.js';
import { EmptyState } from './EmptyState.js';

/**
 * DataTable Column definition.
 * Supports both `header` (public) and `label` (admin) for compatibility.
 */
export interface DataTableColumn<T> {
  key: string;
  /** Column header text (use `label` as alias) */
  header?: string;
  label?: string;
  sortable?: boolean;
  width?: string;
  /** Custom render: (row, index) => ReactNode or (value, row) => ReactNode */
  render?: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  sticky?: boolean;
}

export interface DataTableProps<T extends Record<string, any>> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey?: keyof T | ((row: T) => string | number);
  selectable?: boolean;
  selectedKeys?: (string | number)[];
  onSelectionChange?: (keys: (string | number)[]) => void;
  onRowClick?: (row: T, index: number) => void;
  isLoading?: boolean;
  loadingRows?: number;
  emptyState?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  striped?: boolean;
  hoverable?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  sortState?: { key: string; direction: 'asc' | 'desc' } | null;
  onSortChange?: (state: { key: string; direction: 'asc' | 'desc' } | null) => void;
}

const cellPadding = {
  sm: 'px-3 py-2',
  md: 'px-4 py-3',
  lg: 'px-6 py-4',
};

const alignClass = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/** Simple checkbox for table selection - self-contained, no external deps */
function TableCheckbox({
  checked,
  indeterminate,
  onChange,
  'aria-label': ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  'aria-label'?: string;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={ariaLabel}
      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
    />
  );
}

/** Simple skeleton cell for loading state */
function SkeletonCell({ className = '' }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded bg-gray-200', className)}
      role="presentation"
      aria-hidden
    />
  );
}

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
  emptyTitle = 'No data available',
  emptyDescription,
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
      const val = row[rowKey as keyof T];
      return val != null ? String(val) : index;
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
    if (!currentSort || sortState !== undefined) return data;
    return [...data].sort((a, b) => {
      const aVal = a[currentSort.key];
      const bVal = b[currentSort.key];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const comparison = aVal < bVal ? -1 : 1;
      return currentSort.direction === 'asc' ? comparison : -comparison;
    });
  }, [data, currentSort, sortState]);

  const allSelected = data.length > 0 && selectedKeys.length === data.length;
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

  const getHeader = (col: DataTableColumn<T>) => col.header ?? col.label ?? col.key;

  const defaultEmpty = (
    <EmptyState
      title={emptyTitle}
      description={emptyDescription}
      size="sm"
      className="py-8"
    />
  );

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-gray-200', className)}>
      <table className="w-full border-collapse">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {selectable && (
              <th className={cn(cellPadding[size], 'w-12')}>
                <TableCheckbox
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
                  <span>{getHeader(column)}</span>
                  {column.sortable && (
                    <span className="inline-flex flex-col">
                      <svg
                        className={cn(
                          'w-3 h-3 -mb-1',
                          currentSort?.key === column.key && currentSort.direction === 'asc'
                            ? 'text-blue-600'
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
                          currentSort?.key === column.key && currentSort.direction === 'desc'
                            ? 'text-blue-600'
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
                    <SkeletonCell className="h-4 w-4" />
                  </td>
                )}
                {columns.map((column) => (
                  <td key={column.key} className={cellPadding[size]}>
                    <SkeletonCell className="h-4 w-full" />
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
                {emptyState ?? defaultEmpty}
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
                    isSelected && 'bg-blue-50'
                  )}
                  onClick={() => onRowClick?.(row, rowIndex)}
                >
                  {selectable && (
                    <td
                      className={cellPadding[size]}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <TableCheckbox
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
                        : String(row[column.key as keyof T] ?? '')}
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
