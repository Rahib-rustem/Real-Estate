import { useState, useEffect, useCallback } from 'react';
import {
  getPendingListingsCount,
  getBusinessApplicationsPendingCount,
  getSupportTicketsPendingCount,
  getPendingUserPackagesCount,
} from '../../lib/api';

export interface SidebarPendingCounts {
  moderationQueue: number;
  businessApplications: number;
  supportTickets: number;
  packageSubscriptions: number;
}

const POLL_INTERVAL_MS = 30000;

export function useSidebarPendingCounts() {
  const [counts, setCounts] = useState<SidebarPendingCounts>({
    moderationQueue: 0,
    businessApplications: 0,
    supportTickets: 0,
    packageSubscriptions: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchCounts = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const [moderationQueue, businessApplications, supportTickets, packageSubscriptions] =
        await Promise.all([
          getPendingListingsCount(),
          getBusinessApplicationsPendingCount(),
          getSupportTicketsPendingCount(),
          getPendingUserPackagesCount(),
        ]);
      setCounts({
        moderationQueue,
        businessApplications,
        supportTickets,
        packageSubscriptions,
      });
    } catch (error) {
      console.error('Error fetching sidebar pending counts:', error);
      setCounts({
        moderationQueue: 0,
        businessApplications: 0,
        supportTickets: 0,
        packageSubscriptions: 0,
      });
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCounts(true);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') fetchCounts(false);
    }, POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') fetchCounts(false);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [fetchCounts]);

  return { counts, loading, refresh: () => fetchCounts(true) };
}
