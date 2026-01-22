'use client';

import { useEffect, useState } from 'react';
import { getMyTransactions, Transaction } from '@/shared/libs/api';
import type { CabinetTab } from '../components/CabinetTabs';

export function useTransactions(activeTab: CabinetTab) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string>('');

  const loadTransactions = async () => {
    try {
      setTransactionsError('');
      setTransactionsLoading(true);
      const data = await getMyTransactions();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading transactions:', err);
      setTransactions([]);
      setTransactionsError('Əməliyyatlar yüklənmədi');
    } finally {
      setTransactionsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'cabinet') {
      loadTransactions();
    }
  }, [activeTab]);

  return {
    transactions,
    transactionsLoading,
    transactionsError,
    loadTransactions,
  };
}
