import { useEffect, useMemo, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue.js';

export interface UsePagedQueryOptions<TFilters extends Record<string, unknown> = Record<string, never>> {
  initialPage?: number;
  initialPageSize?: number;
  initialSearch?: string;
  searchDebounceMs?: number;
  initialFilters?: TFilters;
  /** Dependencies that trigger page reset to 1 when changed. Defaults to [search, pageSize, filters]. */
  resetOn?: ReadonlyArray<unknown>;
}

export function usePagedQuery<TFilters extends Record<string, unknown> = Record<string, never>>(
  options: UsePagedQueryOptions<TFilters> = {}
) {
  const {
    initialPage = 1,
    initialPageSize = 10,
    initialSearch = '',
    searchDebounceMs = 300,
    initialFilters = {} as TFilters,
    resetOn,
  } = options;

  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearch] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(search, searchDebounceMs);
  const [filters, setFilters] = useState<TFilters>(initialFilters);

  const resetDeps = useMemo(
    () => resetOn ?? [search, pageSize, filters],
    resetOn !== undefined ? [resetOn] : [search, pageSize, filters]
  );

  useEffect(() => {
    setPage(1);
  }, resetDeps);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    setSearch,
    debouncedSearch,
    filters,
    setFilters,
  };
}
