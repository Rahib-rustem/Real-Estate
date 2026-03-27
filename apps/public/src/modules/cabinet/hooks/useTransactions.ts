'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { getMyTransactions, getPersonalAccountTransactions, getEntityStatusHistory, Transaction, PersonalAccountTransaction, EntityStatusEvent } from '@/shared/libs/api';
import type { CabinetTab } from '../components/CabinetTabs';
import { useI18n } from '@/shared/contexts/I18nContext';

export type TransactionFilter = 'all' | 'personal_account' | 'packages_promotions';

/** Which API sources to fetch for each filter (bina.az approach). Used by hook and tests. */
export function getTransactionFilterSources(filter: TransactionFilter): {
  fetchListingTransactions: boolean;
  fetchEntityStatusHistory: boolean;
  fetchPersonalAccount: boolean;
} {
  switch (filter) {
    case 'all':
      return {
        fetchListingTransactions: true,
        fetchEntityStatusHistory: true,
        fetchPersonalAccount: true,
      };
    case 'personal_account':
      return {
        fetchListingTransactions: false,
        fetchEntityStatusHistory: false,
        fetchPersonalAccount: true,
      };
    case 'packages_promotions':
      return {
        fetchListingTransactions: true,
        fetchEntityStatusHistory: true,
        fetchPersonalAccount: false,
      };
    default:
      return {
        fetchListingTransactions: true,
        fetchEntityStatusHistory: true,
        fetchPersonalAccount: true,
      };
  }
}

// Convert entity status event to transaction-like object for unified display
function statusEventToTransaction(event: EntityStatusEvent): Transaction {
  return {
    id: event.id,
    createdAt: event.createdAt,
    status: 'COMPLETED',
    type: event.action === 'published' ? 'entity_published' : 'entity_unpublished',
    description: event.action === 'published' ? 'Biznes səhifəsi dərc edildi' : 'Biznes səhifəsi deaktiv edildi',
    amount: 0,
    currency: 'AZN',
    actorType: event.actorType,
    actorName: event.actorName,
  } as unknown as Transaction;
}

function isAborted(err: unknown): boolean {
  if (err instanceof Error && err.name === 'CanceledError') return true;
  const e = err as { code?: string };
  return e?.code === 'ERR_CANCELED' || e?.code === 'ABORT_ERR';
}

export function useTransactions(activeTab: CabinetTab, filter?: TransactionFilter) {
  const { t } = useI18n();
  const [transactions, setTransactions] = useState<(Transaction | PersonalAccountTransaction)[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string>('');
  const mountedRef = useRef(true);
  const loadingForFilterRef = useRef<TransactionFilter | null>(null);

  const loadTransactions = useCallback(async (filterType: TransactionFilter, signal: AbortSignal) => {
    loadingForFilterRef.current = filterType;
    try {
      setTransactionsError('');
      setTransactionsLoading(true);

      const allTransactions: (Transaction | PersonalAccountTransaction)[] = [];
      const sources = getTransactionFilterSources(filterType);

      if (sources.fetchListingTransactions) {
        try {
          const listingTransactions = await getMyTransactions(signal);
          if (signal.aborted || !mountedRef.current) return;
          if (Array.isArray(listingTransactions)) {
            allTransactions.push(...listingTransactions);
          }
        } catch (err) {
          if (isAborted(err)) return;
          console.warn('Error loading listing transactions:', err);
        }
      }

      if (sources.fetchEntityStatusHistory) {
        try {
          const statusHistory = await getEntityStatusHistory();
          if (signal.aborted || !mountedRef.current) return;
          const events = statusHistory?.events;
          if (Array.isArray(events)) {
            allTransactions.push(...events.map(statusEventToTransaction));
          }
        } catch (err) {
          if (isAborted(err)) return;
          console.warn('Error loading entity status history:', err);
        }
      }

      if (sources.fetchPersonalAccount) {
        try {
          const personalAccountData = await getPersonalAccountTransactions(undefined, signal);
          if (signal.aborted || !mountedRef.current) return;
          const pt = personalAccountData?.transactions;
          if (Array.isArray(pt)) {
            allTransactions.push(...pt);
          }
        } catch (err) {
          if (isAborted(err)) return;
          console.warn('Error loading personal account transactions:', err);
        }
      }

      if (signal.aborted || !mountedRef.current) return;
      if (loadingForFilterRef.current !== filterType) return;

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
      if (mountedRef.current && loadingForFilterRef.current === filterType) {
        setTransactions([]);
        setTransactionsError(t('cabinet.transactionsLoadError'));
      }
    } finally {
      if (loadingForFilterRef.current === filterType) {
        loadingForFilterRef.current = null;
        if (mountedRef.current) setTransactionsLoading(false);
      }
    }
  }, [t]);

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
