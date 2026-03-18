import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Skeleton } from './Skeleton';
import { EmptyState } from '@apartments/ui';
import { Button } from './Button';
import { Card } from './Card';
import { Checkbox } from './Checkbox';
import { Input } from './Input';
import { Select } from './Select';
import { Alert } from './Alert';
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, SettingsIcon, SaveIcon } from './icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

export interface Column<T> {
  key: string;
  label: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  hidden?: boolean; // For column visibility
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  onRowClick?: (row: T) => void;
  actions?: (row: T) => React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchDebounceMs?: number;
  filterable?: boolean; // Enable advanced filtering
  columnVisibilityStorageKey?: string;
  enableSavedViews?: boolean;
  viewStorageKey?: string;
  showLastUpdated?: boolean;
  lastUpdatedKey?: string;
  lastUpdatedLabel?: string;
  maxWidth?: number | string | null;
  maxHeight?: number | string | null;
  virtualize?: boolean;
  virtualizeRowHeight?: number;
  virtualizeOverscan?: number;
  virtualizeThreshold?: number;
  virtualizeHeight?: number | string | null;
  stickyHeader?: boolean;
  pageSizeOptions?: number[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
  };
  sortable?: boolean;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  sortKey?: string;
  sortDirection?: 'asc' | 'desc';
  rowKey?: (row: T, index: number) => string | number;
  rowClassName?: (row: T, index: number) => string;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  error,
  onRetry,
  retryLabel,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onRowClick,
  actions,
  searchable = false,
  searchPlaceholder,
  searchDebounceMs = 300,
  filterable = false,
  columnVisibilityStorageKey,
  enableSavedViews = false,
  viewStorageKey,
  showLastUpdated = false,
  lastUpdatedKey = 'updatedAt',
  lastUpdatedLabel,
  maxWidth = null,
  maxHeight = null,
  virtualize = false,
  virtualizeRowHeight = 56,
  virtualizeOverscan = 6,
  virtualizeThreshold = 80,
  virtualizeHeight = null,
  stickyHeader = true,
  pageSizeOptions,
  pagination,
  sortable = false,
  onSort,
  sortKey,
  sortDirection,
  rowKey,
  rowClassName,
}: DataTableProps<T>) {
  const { t } = useI18n();
  const resolvedEmptyTitle = emptyTitle || t('common.noData');
  const resolvedSearchPlaceholder = searchPlaceholder || t('common.search');
  const resolvedError = error && error.trim() ? error : null;
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebouncedValue(searchTerm, searchDebounceMs);
  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(10);
  const defaultVisibleKeys = useMemo(
    () => columns.filter(col => !col.hidden).map(col => col.key),
    [columns]
  );
  const storageKey = useMemo(() => {
    if (columnVisibilityStorageKey) {
      return `datatable:columns:${columnVisibilityStorageKey}`;
    }
    if (typeof window === 'undefined') {
      return null;
    }
    const columnsKey = columns.map(col => col.key).join('|');
    return `datatable:columns:${window.location.pathname}:${columnsKey}`;
  }, [columnVisibilityStorageKey, columns]);
  const viewsStorageKey = useMemo(() => {
    if (viewStorageKey) return `datatable:views:${viewStorageKey}`;
    if (!storageKey) return null;
    return `${storageKey}:views`;
  }, [storageKey, viewStorageKey]);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    () => new Set(defaultVisibleKeys)
  );
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [showViewMenu, setShowViewMenu] = useState(false);
  const [viewName, setViewName] = useState('');
  const [savedViews, setSavedViews] = useState<Array<{
    name: string;
    searchTerm: string;
    visibleColumns: string[];
    sortKey?: string;
    sortDirection?: 'asc' | 'desc';
    pageSize?: number;
  }>>([]);
  const columnMenuRef = useRef<HTMLDivElement | null>(null);
  const viewMenuRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  useEffect(() => {
    if (!storageKey) {
      setVisibleColumns(new Set(defaultVisibleKeys));
      return;
    }
    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      setVisibleColumns(new Set(defaultVisibleKeys));
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const next = parsed.filter(key => columns.some(col => col.key === key));
        if (next.length) {
          setVisibleColumns(new Set(next));
          return;
        }
      } else if (parsed?.visible && Array.isArray(parsed.visible)) {
        const known = Array.isArray(parsed.known) ? parsed.known : [];
        const next = new Set<string>(parsed.visible.filter((key: string) => columns.some(col => col.key === key)));
        columns.forEach((col) => {
          if (!known.includes(col.key) && !col.hidden) {
            next.add(col.key);
          }
        });
        if (next.size) {
          setVisibleColumns(next);
          return;
        }
      }
    } catch {
      setVisibleColumns(new Set(defaultVisibleKeys));
      return;
    }
    setVisibleColumns(new Set(defaultVisibleKeys));
  }, [storageKey, defaultVisibleKeys, columns]);

  useEffect(() => {
    if (!storageKey) return;
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        visible: Array.from(visibleColumns),
        known: columns.map(col => col.key),
      })
    );
  }, [storageKey, visibleColumns, columns]);

  useEffect(() => {
    if (!viewsStorageKey || !enableSavedViews) {
      setSavedViews([]);
      return;
    }
    const stored = localStorage.getItem(viewsStorageKey);
    if (!stored) {
      setSavedViews([]);
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        setSavedViews(parsed.filter((view) => view && typeof view.name === 'string'));
        return;
      }
    } catch {
      // Ignore invalid storage.
    }
    setSavedViews([]);
  }, [viewsStorageKey, enableSavedViews]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (showColumnMenu && columnMenuRef.current && !columnMenuRef.current.contains(target)) {
        setShowColumnMenu(false);
      }
      if (showViewMenu && viewMenuRef.current && !viewMenuRef.current.contains(target)) {
        setShowViewMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showColumnMenu, showViewMenu]);

  useEffect(() => {
    if (!scrollRef.current) return;
    const element = scrollRef.current;
    const updateHeight = () => setContainerHeight(element.clientHeight);
    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [maxHeight, virtualizeHeight, virtualize, data.length]);

  // Filter visible columns
  const visibleColumnsList = useMemo(() => {
    return columns.filter(col => visibleColumns.has(col.key));
  }, [columns, visibleColumns]);

  const filteredData = useMemo(() => {
    if (!searchable || !debouncedSearchTerm) return data;
    return data.filter((row) =>
      visibleColumnsList.some((col) => {
        const value = row[col.key];
        return value?.toString().toLowerCase().includes(debouncedSearchTerm.toLowerCase());
      })
    );
  }, [data, debouncedSearchTerm, visibleColumnsList, searchable]);

  const lastUpdatedAt = useMemo(() => {
    if (!showLastUpdated) return null;
    let latest: Date | null = null;
    for (const row of data) {
      const value = row[lastUpdatedKey];
      if (!value) continue;
      const date = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(date.getTime())) continue;
      if (!latest || date > latest) {
        latest = date;
      }
    }
    return latest;
  }, [data, lastUpdatedKey, showLastUpdated]);

  useEffect(() => {
    if (pagination) return;
    setClientPage(1);
  }, [pagination, searchTerm, visibleColumnsList, data]);

  useEffect(() => {
    if (pagination) return;
    const maxPage = Math.max(1, Math.ceil(filteredData.length / clientPageSize));
    if (clientPage > maxPage) {
      setClientPage(maxPage);
    }
  }, [pagination, filteredData.length, clientPage, clientPageSize]);

  const handleSort = (key: string) => {
    if (!sortable || !onSort) return;
    const newDirection = sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc';
    onSort(key, newDirection);
  };

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const top = scrollRef.current.scrollTop;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => setScrollTop(top));
  }, []);

  const saveViews = useCallback((nextViews: typeof savedViews) => {
    setSavedViews(nextViews);
    if (!viewsStorageKey) return;
    localStorage.setItem(viewsStorageKey, JSON.stringify(nextViews));
  }, [viewsStorageKey]);

  const handleSaveView = useCallback(() => {
    const name = viewName.trim();
    if (!name || !viewsStorageKey) return;
    const view = {
      name,
      searchTerm,
      visibleColumns: Array.from(visibleColumns),
      sortKey,
      sortDirection,
      pageSize: pagination?.pageSize ?? clientPageSize,
    };
    const nextViews = savedViews.filter((item) => item.name !== name);
    nextViews.unshift(view);
    saveViews(nextViews.slice(0, 10));
    setViewName('');
  }, [viewName, viewsStorageKey, searchTerm, visibleColumns, sortKey, sortDirection, pagination?.pageSize, clientPageSize, savedViews, saveViews]);

  const handleApplyView = useCallback((view: typeof savedViews[number]) => {
    setSearchTerm(view.searchTerm || '');
    const nextVisible = view.visibleColumns?.length ? view.visibleColumns : defaultVisibleKeys;
    setVisibleColumns(new Set(nextVisible));
    if (pagination?.onPageChange) {
      pagination.onPageChange(1);
    } else {
      setClientPage(1);
    }
    if (pagination?.onPageSizeChange && view.pageSize) {
      pagination.onPageSizeChange(view.pageSize);
    } else if (!pagination?.onPageSizeChange && view.pageSize) {
      setClientPageSize(view.pageSize);
    }
    if (view.sortKey && onSort) {
      onSort(view.sortKey, view.sortDirection ?? 'asc');
    }
  }, [defaultVisibleKeys, onSort, pagination]);

  const handleResetView = useCallback(() => {
    setSearchTerm('');
    setVisibleColumns(new Set(defaultVisibleKeys));
    if (pagination?.onPageChange) {
      pagination.onPageChange(1);
    } else {
      setClientPage(1);
    }
  }, [defaultVisibleKeys, pagination]);

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (!sortable && sortKey !== columnKey) return null;
    if (sortKey !== columnKey) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  if (loading) {
    const skeletonColumns = columns.filter((col) => defaultVisibleKeys.includes(col.key));
    const skeletonRowCount = 6;
    return (
      <Card padding="none" className="w-full min-w-0 overflow-hidden">
        {(searchable || filterable || (enableSavedViews && viewsStorageKey)) && (
          <div className="p-4 border-b border-gray-200 bg-gray-50/50">
            <div className="flex items-center gap-3">
              {searchable && (
                <div className="flex-1">
                  <Skeleton variant="rectangular" width="100%" height={40} className="rounded-lg" />
                </div>
              )}
              {filterable && (
                <Skeleton variant="rectangular" width={100} height={36} className="rounded-lg" />
              )}
              {enableSavedViews && viewsStorageKey && (
                <Skeleton variant="rectangular" width={90} height={36} className="rounded-lg" />
              )}
            </div>
          </div>
        )}
        <div className="min-w-0 w-full overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200" style={{ width: '100%', minWidth: 'max-content' }}>
            <thead className="bg-gray-50">
              <tr>
                {skeletonColumns.map((col) => (
                  <th
                    key={col.key}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    <Skeleton variant="text" width="80%" height={14} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.from({ length: skeletonRowCount }).map((_, rowIdx) => (
                <tr key={rowIdx}>
                  {skeletonColumns.map((col) => (
                    <td key={col.key} className="px-6 py-4 whitespace-nowrap">
                      <Skeleton variant="text" width={rowIdx % 3 === 0 ? '90%' : '70%'} height={16} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  if (filteredData.length === 0 && !loading) {
    return (
      <Card padding="md" className="w-full">
        {resolvedError && (
          <Alert
            variant="error"
            title={t('errors.generic')}
            description={resolvedError}
            action={
              onRetry ? (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  {retryLabel || t('common.retry')}
                </Button>
              ) : undefined
            }
            className="mb-4"
          />
        )}
        <EmptyState
          title={resolvedEmptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </Card>
    );
  }

  const activePagination = pagination ?? {
    page: clientPage,
    pageSize: clientPageSize,
    total: filteredData.length,
    onPageChange: setClientPage,
    onPageSizeChange: setClientPageSize,
  };
  const totalPages = Math.max(1, Math.ceil(activePagination.total / activePagination.pageSize));
  const resolvedPageSizeOptions = pageSizeOptions ?? [10, 20, 30, 50];
  const displayData = pagination
    ? filteredData
    : filteredData.slice(
        (clientPage - 1) * clientPageSize,
        (clientPage - 1) * clientPageSize + clientPageSize
      );

  const resolvedMaxWidth = maxWidth === null ? undefined : maxWidth;
  const resolvedMaxHeight = maxHeight === null ? undefined : maxHeight;
  const resolvedVirtualHeight = virtualizeHeight === null ? undefined : virtualizeHeight;
  const candidateVirtualHeight = virtualize
    ? (resolvedVirtualHeight ?? resolvedMaxHeight ?? 480)
    : resolvedMaxHeight;
  const shouldVirtualize = virtualize && Boolean(candidateVirtualHeight) && displayData.length >= virtualizeThreshold;
  const resolvedContainerHeight = shouldVirtualize ? candidateVirtualHeight : resolvedMaxHeight;
  const totalRows = displayData.length;
  const viewportHeight = containerHeight || (typeof resolvedContainerHeight === 'number' ? resolvedContainerHeight : 0);
  const startIndex = shouldVirtualize
    ? Math.max(0, Math.floor(scrollTop / virtualizeRowHeight) - virtualizeOverscan)
    : 0;
  const endIndex = shouldVirtualize
    ? Math.min(totalRows, Math.ceil((scrollTop + viewportHeight) / virtualizeRowHeight) + virtualizeOverscan)
    : totalRows;
  const renderRows = shouldVirtualize ? displayData.slice(startIndex, endIndex) : displayData;
  const topSpacer = shouldVirtualize ? startIndex * virtualizeRowHeight : 0;
  const bottomSpacer = shouldVirtualize ? (totalRows - endIndex) * virtualizeRowHeight : 0;

  return (
    <Card padding="none" className="w-full min-w-0 overflow-hidden">
      {resolvedError && (
        <div className="px-4 pt-4">
          <Alert
            variant="error"
            title={t('errors.generic')}
            description={resolvedError}
            action={
              onRetry ? (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  {retryLabel || t('common.retry')}
                </Button>
              ) : undefined
            }
          />
        </div>
      )}
      {showLastUpdated && lastUpdatedAt && (
        <div className="px-4 pt-3 text-xs text-gray-500">
          {lastUpdatedLabel || t('admin.updatedAt')}: {lastUpdatedAt.toLocaleString()}
        </div>
      )}
      {/* Search and Column Controls */}
      {(searchable || filterable || (enableSavedViews && viewsStorageKey)) && (
        <div className="p-4 border-b border-gray-200 bg-gray-50/50">
          <div className="flex items-center gap-3">
            {searchable && (
              <div className="flex-1 relative">
                <Input
                  type="text"
                  placeholder={resolvedSearchPlaceholder}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  icon={<SearchIcon className="w-5 h-5" />}
                />
              </div>
            )}
            {enableSavedViews && viewsStorageKey && (
              <div className="relative" ref={viewMenuRef}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<SaveIcon className="w-4 h-4" />}
                  onClick={() => setShowViewMenu(!showViewMenu)}
                >
                  {t('admin.views')}
                </Button>
                {showViewMenu && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50 p-2 max-h-96 overflow-y-auto">
                    <div className="text-xs font-semibold text-gray-700 mb-2 px-2">{t('admin.savedViews')}</div>
                    {savedViews.length === 0 && (
                      <div className="px-2 text-xs text-gray-500">{t('admin.noSavedViews')}</div>
                    )}
                    {savedViews.map((view) => (
                      <button
                        key={view.name}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-50 text-sm text-gray-700"
                        onClick={() => {
                          handleApplyView(view);
                          setShowViewMenu(false);
                        }}
                      >
                        {view.name}
                      </button>
                    ))}
                    <div className="border-t border-gray-200 my-2" />
                    <div className="px-2 space-y-2">
                      <Input
                        type="text"
                        placeholder={t('admin.viewName')}
                        value={viewName}
                        onChange={(e) => setViewName(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleSaveView}
                          disabled={!viewName.trim()}
                          className="flex-1"
                        >
                          {t('common.save')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleResetView}
                        >
                          {t('common.reset')}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            {filterable && (
              <div className="relative" ref={columnMenuRef}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<SettingsIcon className="w-4 h-4" />}
                  onClick={() => setShowColumnMenu(!showColumnMenu)}
                >
                  {t('admin.columns')}
                </Button>
                {showColumnMenu && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 z-50 p-2 max-h-96 overflow-y-auto">
                    <div className="text-xs font-semibold text-gray-700 mb-2 px-2">{t('admin.showColumns')}</div>
                    {columns.map((col) => (
                      <Checkbox
                        key={col.key}
                        checked={visibleColumns.has(col.key)}
                        onChange={() => toggleColumn(col.key)}
                        label={<span className="text-sm text-gray-700">{col.label}</span>}
                        className="px-2 py-1.5 hover:bg-gray-50 rounded"
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Table Container - min-w-0 allows shrink so overflow scroll works in flex layouts; only table scrolls on small screens */}
      <div
        className="min-w-0 w-full overflow-x-auto"
        style={{
          maxWidth: resolvedMaxWidth,
          maxHeight: resolvedContainerHeight,
          overflowY: resolvedContainerHeight ? 'auto' : undefined,
        }}
        ref={scrollRef}
        onScroll={shouldVirtualize ? handleScroll : undefined}
      >
        <table className="min-w-full divide-y divide-gray-200" style={{ width: '100%', minWidth: 'max-content' }}>
          <thead className="bg-gray-50">
            <tr>
              {visibleColumnsList.map((column) => (
                <th
                  key={column.key}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : ''
                  } ${stickyHeader ? 'sticky top-0 z-10 bg-gray-50' : ''}`}
                  style={{ width: column.width }}
                  aria-sort={
                    sortKey === column.key
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <div className="flex items-center gap-2">
                    <span>{column.label}</span>
                    {column.sortable && onSort ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSort(column.key)}
                        className="p-1 h-auto text-gray-400 hover:text-gray-700"
                        aria-label={t('common.sort')}
                        icon={<SortIcon columnKey={column.key} />}
                      />
                    ) : (
                      sortKey === column.key && <SortIcon columnKey={column.key} />
                    )}
                  </div>
                </th>
              ))}
              {actions && (
                <th
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    stickyHeader ? 'sticky top-0 z-10 bg-gray-50' : ''
                  }`}
                >
                  {t('common.actions')}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {topSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={visibleColumnsList.length + (actions ? 1 : 0)} style={{ height: topSpacer, padding: 0 }} />
              </tr>
            )}
            {renderRows.map((row, index) => {
              const rowIndex = shouldVirtualize ? startIndex + index : index;
              const key = rowKey ? rowKey(row, rowIndex) : rowIndex;
              return (
                <tr
                  key={key}
                  onClick={() => onRowClick?.(row)}
                  onKeyDown={(event) => {
                    if (!onRowClick) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  role={onRowClick ? 'button' : undefined}
                  tabIndex={onRowClick ? 0 : -1}
                  className={`hover:bg-gray-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${rowClassName ? rowClassName(row, rowIndex) : ''}`}
                  style={shouldVirtualize ? { height: virtualizeRowHeight } : undefined}
                >
                  {visibleColumnsList.map((column) => (
                    <td
                      key={column.key}
                      className={`px-6 py-4 whitespace-nowrap text-sm ${
                        column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        {actions(row)}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            {bottomSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={visibleColumnsList.length + (actions ? 1 : 0)} style={{ height: bottomSpacer, padding: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {activePagination && (
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50/50 flex items-center justify-between">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
            <div>
              {t('common.showing')}{' '}
              <span className="font-medium">
                {activePagination.total === 0 ? 0 : (activePagination.page - 1) * activePagination.pageSize + 1}
              </span>{' '}
              {t('common.to')}{' '}
              <span className="font-medium">
                {activePagination.total === 0 ? 0 : Math.min(activePagination.page * activePagination.pageSize, activePagination.total)}
              </span>{' '}
              {t('common.of')}{' '}
              <span className="font-medium">{activePagination.total}</span> {t('common.results')}
            </div>
            {activePagination.onPageSizeChange && resolvedPageSizeOptions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">{t('common.rowsPerPage')}</span>
                <Select
                  value={activePagination.pageSize}
                  onChange={(e) => activePagination.onPageSizeChange?.(Number(e.target.value))}
                  options={resolvedPageSizeOptions.map((value) => ({ value, label: String(value) }))}
                  className="w-20 py-1 text-xs"
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<ChevronLeftIcon className="w-4 h-4" />}
              onClick={() => activePagination.onPageChange(activePagination.page - 1)}
              disabled={activePagination.page === 1}
            >
              {t('common.previous')}
            </Button>
            <span className="text-sm text-gray-700 px-3">
              {t('common.page')} {activePagination.page} {t('common.of')} {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={<ChevronRightIcon className="w-4 h-4" />}
              iconPosition="right"
              onClick={() => activePagination.onPageChange(activePagination.page + 1)}
              disabled={activePagination.page >= totalPages}
            >
              {t('common.next')}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
