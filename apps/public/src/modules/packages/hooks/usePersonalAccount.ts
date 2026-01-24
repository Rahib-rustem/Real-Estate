'use client';

import { useState, useEffect } from 'react';
import { getPersonalAccountBalance, topUpPersonalAccount, PersonalAccount, PersonalAccountTransaction } from '@/shared/libs/api';

export function usePersonalAccount() {
  const [account, setAccount] = useState<PersonalAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadAccount() {
      try {
        setLoading(true);
        setError(null);
        const data = await getPersonalAccountBalance();
        setAccount(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load personal account');
        console.error('Error loading personal account:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAccount();
  }, []);

  const refresh = async () => {
    try {
      const data = await getPersonalAccountBalance();
      setAccount(data);
    } catch (err: any) {
      setError(err.message || 'Failed to refresh personal account');
    }
  };

  const topUp = async (amount: number, paymentMethod: 'bank_card' | 'terminal' | 'portmanat') => {
    const transaction = await topUpPersonalAccount({ amount, paymentMethod });
    // Refresh balance after top-up
    await refresh();
    return transaction;
  };

  return { account, loading, error, refresh, topUp };
}
