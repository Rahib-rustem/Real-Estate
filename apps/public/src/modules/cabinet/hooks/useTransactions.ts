'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { getMyTransactions, getPersonalAccountTransactions, Transaction, PersonalAccountTransaction } from '@/shared/libs/api';
import type { CabinetTab } from '../components/CabinetTabs';

export type TransactionFilter = 'all' | 'personal_account' | 'packages_promotions';

function isAborted(err: unknown): boolean {
  if (err instanceof Error && err.name === 'CanceledError') return true;
  const e = err as { code?: string };
  return e?.code === 'ERR_CANCELED' || e?.code === 'ABORT_ERR';
}

let transactionsLoadInFlight = false;

export function useTransactions(activeTab: CabinetTab, filter?: TransactionFilter) {
  const [transactions, setTransactions] = useState<(Transaction | PersonalAccountTransaction)[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string>('');
  const mountedRef = useRef(true);

  const loadTransactions = useCallback(async (filterType: TransactionFilter, signal: AbortSignal) => {
    if (transactionsLoadInFlight) return;
    transactionsLoadInFlight = true;
    try {
      setTransactionsError('');
      setTransactionsLoading(true);

      const allTransactions: (Transaction | PersonalAccountTransaction)[] = [];

      if (filterType === 'all' || filterType === 'packages_promotions') {
        try {
          const listingTransactions = await getMyTransactions(signal);
          if (!mountedRef.current) return;
          allTransactions.push(...listingTransactions);
        } catch (err) {
          if (isAborted(err)) return;
          console.warn('Error loading listing transactions:', err);
        }
      }

      if (filterType === 'all' || filterType === 'personal_account') {
        try {
          const personalAccountData = await getPersonalAccountTransactions(undefined, signal);
          if (!mountedRef.current) return;
          allTransactions.push(...personalAccountData.transactions);
        } catch (err) {
          if (isAborted(err)) return;
          console.warn('Error loading personal account transactions:', err);
        }
      }

      if (!mountedRef.current) return;

      let result = allTransactions;
      if (filterType === 'packages_promotions') {
        result = allTransactions.filter((t) => {
          const type = 'type' in t ? (t as { type?: string }).type : undefined;
          const status = 'status' in t ? (t as { status?: string }).status : undefined;
          const refundTypes = ['refund', 'refunded'];
          if (type && refundTypes.includes(String(type).toLowerCase())) return false;
          if (status && String(status).toLowerCase() === 'refunded') return false;
          return true;
        });
      }

      result.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA;
      });

      setTransactions(result);
    } catch (err) {
      if (isAborted(err)) return;
      console.error('Error loading transactions:', err);
      if (mountedRef.current) {
        setTransactions([]);
        setTransactionsError('Əməliyyatlar yüklənmədi');
      }
    } finally {
      transactionsLoadInFlight = false;
      if (mountedRef.current) setTransactionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'cabinet') return;

    mountedRef.current = true;
    let controller: AbortController | null = null;

    // Defer fetch briefly so duplicate effect runs (e.g. useSearchParams re-render,
    // hydration) are collapsed: first run's timer gets cleared by cleanup before it
    // fires, so we only fetch once.
    const DEFER_MS = 50;
    const timer = setTimeout(() => {
      if (!mountedRef.current) return;
      controller = new AbortController();
      loadTransactions(filter || 'all', controller.signal);
    }, DEFER_MS);

    return () => {
      mountedRef.current = false;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [activeTab, filter, loadTransactions]);

  return {
    transactions,
    transactionsLoading,
    transactionsError,
    loadTransactions: (filterType: TransactionFilter) => {
      if (activeTab !== 'cabinet') return;
      const ctrl = new AbortController();
      loadTransactions(filterType, ctrl.signal);
    },
  };
}
