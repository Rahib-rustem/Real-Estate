import { useGetPendingListingsCountQuery } from '@/api';

const POLL_INTERVAL_MS = 30000;

export function usePendingCount() {
  const { data: count = 0, isLoading: loading, refetch } =
    useGetPendingListingsCountQuery(undefined, { pollingInterval: POLL_INTERVAL_MS });

  return { count, loading, refresh: refetch };
}
