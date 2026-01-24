'use client';

import { useState, useEffect } from 'react';
import { getServiceBalance, getListingBalance, ServiceBalance, ListingBalance } from '@/shared/libs/api';

export function useServiceBalance(
  entityType: 'residential_complex' | 'agency' | undefined,
  entityId: string | undefined
) {
  const [balance, setBalance] = useState<ServiceBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadBalance() {
      if (!entityType || !entityId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await getServiceBalance(entityType, entityId);
        setBalance(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load service balance');
        console.error('Error loading service balance:', err);
      } finally {
        setLoading(false);
      }
    }

    loadBalance();
  }, [entityType, entityId]);

  return { balance, loading, error };
}

export function useListingBalance(agencyId: string | undefined) {
  const [balance, setBalance] = useState<ListingBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadBalance() {
      if (!agencyId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await getListingBalance(agencyId);
        setBalance(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load listing balance');
        console.error('Error loading listing balance:', err);
      } finally {
        setLoading(false);
      }
    }

    loadBalance();
  }, [agencyId]);

  return { balance, loading, error };
}
