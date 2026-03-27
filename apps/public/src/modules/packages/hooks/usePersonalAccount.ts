'use client';

import { useState, useEffect } from 'react';
import { getPersonalAccountBalance, topUpPersonalAccount, PersonalAccountTransaction } from '@/shared/libs/api';

export function usePersonalAccount() {
  const [account, setAccount] = useState<{ balance: number; lastUpdated: string } | null>(null);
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
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setAccount(null);
          setError(null);
        } else {
          setError(err.message || 'Balans yüklənə bilmədi');
          console.error('Error loading personal account:', err);
        }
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
      setError(err.message || 'Balans yenilənə bilmədi');
    }
  };

  const topUp = async (amount: number, paymentMethod: 'bank_card' | 'terminal' | 'portmanat') => {
    // Pass paymentRef to auto-complete transaction (fake payment for now)
    const transaction = await topUpPersonalAccount({
      amount,
      paymentMethod,
      paymentRef: `topup_${Date.now()}`, // Auto-complete transaction
    });
    // Refresh balance after top-up
    await refresh();
    return transaction;
  };

  return { account, loading, error, refresh, topUp };
}
