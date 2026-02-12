'use client';

import { useState, useEffect } from 'react';
import { getServiceBalance, getListingBalance, getListingQuotaStatus, getIndividualAgentListingQuota, ServiceBalance, ListingBalance, ListingQuotaStatus, type IndividualAgentListingQuota, REFRESH_BALANCE_EVENT } from '@/shared/libs/api';

export function useServiceBalance(
  entityType: 'residential_complex' | 'agency' | 'individual_agent' | undefined,
  entityId: string | undefined
) {
  const [balance, setBalance] = useState<ServiceBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBalance = async () => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }
    // Fərdi agent has no service balance
    if (entityType === 'individual_agent') {
      setBalance(null);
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
  };

  useEffect(() => {
    loadBalance();
  }, [entityType, entityId]);

  return { balance, loading, error, refresh: loadBalance };
}

export function useIndividualAgentQuota() {
  const [quota, setQuota] = useState<IndividualAgentListingQuota | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQuota = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getIndividualAgentListingQuota();
      setQuota(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load quota');
      console.error('Error loading individual agent quota:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuota();
  }, []);

  useEffect(() => {
    const handler = () => loadQuota();
    window.addEventListener(REFRESH_BALANCE_EVENT, handler);
    return () => window.removeEventListener(REFRESH_BALANCE_EVENT, handler);
  }, []);

  return { quota, loading, error, refresh: loadQuota };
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

export function useListingQuotaStatus(agencyId: string | undefined) {
  const [status, setStatus] = useState<ListingQuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    if (!agencyId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getListingQuotaStatus(agencyId);
      setStatus(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load listing quota status');
      console.error('Error loading listing quota status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [agencyId]);

  return { status, loading, error, refresh: loadStatus };
}
