'use client';

import { useEffect, useState } from 'react';
import { getMyListings } from '@/shared/libs/api';
import type { ListingResponse } from '@/lib/apartments-shared';
import type { CabinetTab } from '../components/CabinetTabs';
import { filterListings, getListingStats, getPaymentPendingCount } from '../utils/listings';

export function useListings(activeTab: CabinetTab, statusFilter: string) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const loadListings = async () => {
    try {
      const response = await getMyListings({ page: 1, limit: 1000 });
      setListings(response?.data || []);
    } catch (err) {
      console.error('Error loading listings:', err);
      setListings([]); // Ensure listings is always an array
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'listings') {
      loadListings();
    }
  }, [activeTab, statusFilter]);

  const filteredListings = filterListings(listings || [], statusFilter);
  const stats = getListingStats(listings || []);
  const paymentPendingCount = getPaymentPendingCount(listings || []);

  return {
    listings,
    loading,
    filteredListings,
    stats,
    paymentPendingCount,
    loadListings,
  };
}
