import { useEffect, useState } from 'react';
import {
  useGetPendingListingsCountQuery,
  useGetBusinessApplicationsPendingCountQuery,
  useGetSupportTicketsPendingCountQuery,
  useGetPendingUserPackagesCountQuery,
} from '@/api';

export interface SidebarPendingCounts {
  moderationQueue: number;
  businessApplications: number;
  supportTickets: number;
  packageSubscriptions: number;
}

const POLL_INTERVAL_MS = 30000;

export function useSidebarPendingCounts() {
  const [isVisible, setIsVisible] = useState(() => document.visibilityState === 'visible');
  const pollingInterval = isVisible ? POLL_INTERVAL_MS : 0;

  const {
    data: moderationQueue = 0,
    isLoading: moderationLoading,
    refetch: refetchModeration,
  } = useGetPendingListingsCountQuery(undefined, { pollingInterval });
  const {
    data: businessApplications = 0,
    isLoading: businessLoading,
    refetch: refetchBusiness,
  } = useGetBusinessApplicationsPendingCountQuery(undefined, { pollingInterval });
  const {
    data: supportTickets = 0,
    isLoading: supportLoading,
    refetch: refetchSupport,
  } = useGetSupportTicketsPendingCountQuery(undefined, { pollingInterval });
  const {
    data: packageSubscriptions = 0,
    isLoading: packagesLoading,
    refetch: refetchPackages,
  } = useGetPendingUserPackagesCountQuery(undefined, { pollingInterval });

  const refresh = () => {
    refetchModeration();
    refetchBusiness();
    refetchSupport();
    refetchPackages();
  };

  useEffect(() => {
    const onVisibilityChange = () => {
      const visible = document.visibilityState === 'visible';
      setIsVisible(visible);
      if (visible) refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [refetchModeration, refetchBusiness, refetchSupport, refetchPackages]);

  const counts: SidebarPendingCounts = {
    moderationQueue,
    businessApplications,
    supportTickets,
    packageSubscriptions,
  };

  const loading =
    moderationLoading || businessLoading || supportLoading || packagesLoading;

  return { counts, loading, refresh };
}
