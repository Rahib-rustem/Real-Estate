import { useEffect, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

interface UsePagedQueryOptions<TFilters extends Record<string, any>> {
  initialPage?: number;
  initialPageSize?: number;
  initialSearch?: string;
  searchDebounceMs?: number;
  initialFilters?: TFilters;
  resetOn?: ReadonlyArray<unknown>;
}

export function usePagedQuery<TFilters extends Record<string, any> = Record<string, never>>(
  options: UsePagedQueryOptions<TFilters> = {},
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

  useEffect(() => {
    setPage(1);
  }, resetOn ?? [search, pageSize, filters]);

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
