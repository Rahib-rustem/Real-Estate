'use client';

import { useState, useMemo, useEffect } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import {
  DataTable,
  Button,
  Badge,
  EmptyState,
  EmptyStateIcons,
  Alert,
  Pagination,
  type Column,
} from '@/design-system';
import type { Transaction, PersonalAccountTransaction } from '@/shared/libs/api';
import { getTransactionReceipt } from '@/shared/libs/api';
import type { TransactionFilter } from '../hooks/useTransactions';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';

const STATUS_BADGE_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  completed: 'success',
  COMPLETED: 'success',
  pending: 'warning',
  PENDING: 'warning',
  failed: 'error',
  FAILED: 'error',
  cancelled: 'default',
  refunded: 'default',
  REFUNDED: 'default',
};

function mapTransactionStatus(status: string, t: (key: string) => string): string {
  const norm = status.toLowerCase();
  const table: Record<string, string> = {
    completed: t('cabinet.txStatusCompleted'),
    pending: t('cabinet.txStatusPending'),
    failed: t('cabinet.txStatusFailed'),
    refunded: t('cabinet.txStatusRefunded'),
    cancelled: t('cabinet.txStatusCancelled'),
  };
  return table[norm] || status || '—';
}

function transactionToRow(
  item: Transaction | PersonalAccountTransaction,
  t: (key: string) => string,
  dateLocale: string,
): TransactionRow {
  const type = 'type' in item ? String((item as { type?: string }).type || '') : '';
  const isEntityStatusEvent = type === 'entity_published' || type === 'entity_unpublished';

  let desc: string;
  if (isEntityStatusEvent) {
    const actorType = (item as Transaction).actorType;
    const actorName = (item as Transaction).actorName;
    const actorLabel = actorType === 'admin' ? t('cabinet.txActorAdmin') : t('cabinet.txActorUser');
    desc = actorName ? `${actorLabel}: ${actorName}` : actorLabel;
  } else {
    desc =
      'listing' in item && item.listing
        ? item.listing.title || t('cabinet.txListingDeleted')
        : 'description' in item && item.description
          ? item.description
          : t('cabinet.txOperation');
  }

  const typeLabels: Record<string, string> = {
    top_up: t('cabinet.txTypeTopUp'),
    purchase: t('cabinet.txTypePurchase'),
    refund: t('cabinet.txTypeRefund'),
    refunded: t('cabinet.txTypeRefund'),
    promotion_purchase: t('cabinet.txTypePromotion'),
    entity_published: t('cabinet.txTypeEntityPublished'),
    entity_unpublished: t('cabinet.txTypeEntityUnpublished'),
  };

  const typeLabel =
    typeLabels[type] ||
    (type.toLowerCase().includes('refund') ? t('cabinet.txTypeRefund') : type ? t('cabinet.txTypeOperation') : '—');

  const status = 'status' in item ? String((item as { status?: string }).status ?? '') : '';
  const statusNorm = status.toLowerCase();
  const statusVariant =
    STATUS_BADGE_VARIANT[status] ?? STATUS_BADGE_VARIANT[statusNorm] ?? 'default';
  const amount =
    typeof (item as { amount?: number | string }).amount === 'string'
      ? parseFloat((item as { amount: string }).amount)
      : (item as { amount?: number }).amount ?? 0;
  const currency = 'currency' in item ? String((item as { currency?: string }).currency ?? '') : '₼';
  const currencyDisplay = !currency || currency === 'AZN' ? '₼' : currency;
  const createdAt = new Date(item.createdAt).toLocaleString(dateLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const createdAtSort = new Date(item.createdAt).getTime();
  const isPersonalAccountTransaction = ['top_up', 'purchase', 'refund'].includes(type);

  return {
    id: item.id,
    description: desc,
    typeLabel,
    status: mapTransactionStatus(status, t),
    statusVariant,
    createdAt,
    createdAtSort,
    amount,
    amountDisplay: isEntityStatusEvent ? '—' : `${amount.toFixed(2)} ${currencyDisplay}`,
    currency: currencyDisplay,
    shortId: item.id.substring(0, 8),
    type,
    statusRaw: status,
    isPersonalAccountTransaction,
  };
}

export interface TransactionRow {
  id: string;
  description: string;
  typeLabel: string;
  status: string;
  statusVariant: 'success' | 'warning' | 'error' | 'default';
  createdAt: string;
  createdAtSort: number;
  amount: number;
  amountDisplay: string;
  currency: string;
  shortId: string;
  type: string;
  statusRaw: string;
  isPersonalAccountTransaction: boolean;
}

export interface TransactionsTableProps {
  transactions: (Transaction | PersonalAccountTransaction)[];
  loading: boolean;
  error: string;
  filter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
}

const ReceiptIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

export function TransactionsTable({
  transactions,
  loading,
  error,
  filter,
  onFilterChange,
}: TransactionsTableProps) {
  const { t, language } = useI18n();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [sortState, setSortState] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'createdAtSort',
    direction: 'desc',
  });
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const pageSize = 10;

  const dateLocale = language === 'az' ? 'az-AZ' : language === 'ru' ? 'ru-RU' : 'en-GB';

  const handleDownloadReceipt = async (transactionId: string) => {
    try {
      setDownloadingReceiptId(transactionId);
      const receipt = await getTransactionReceipt(transactionId);

      if (receipt.html) {
        const printWindow = window.open('', '_blank', 'width=500,height=700');
        if (printWindow) {
          printWindow.document.write(receipt.html);
          printWindow.document.close();
        }
      }
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t('cabinet.receiptDownloadError')), 'error');
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const rawRows = useMemo(
    () => transactions.map((item) => transactionToRow(item, t, dateLocale)),
    [transactions, t, language, dateLocale],
  );

  const rows = useMemo(() => {
    if (!sortState) return rawRows;
    return [...rawRows].sort((a, b) => {
      const aVal = a[sortState.key as keyof TransactionRow];
      const bVal = b[sortState.key as keyof TransactionRow];
      if (aVal === bVal) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const cmp = aVal < bVal ? -1 : 1;
      return sortState.direction === 'asc' ? cmp : -cmp;
    });
  }, [rawRows, sortState]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [page, pageSize, rows]);

  useEffect(() => {
    setPage(1);
  }, [filter, sortState?.key, sortState?.direction]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const columns: Column<TransactionRow>[] = useMemo(
    () => [
      {
        key: 'description',
        header: t('cabinet.txColumnDescription'),
        width: '32%',
        render: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate" title={row.description}>
              {row.description}
            </p>
            <span
              className="text-xs text-gray-500 tabular-nums"
              title={`${t('cabinet.txIdTooltip')}: ${row.id}`}
            >
              {row.shortId}…
            </span>
          </div>
        ),
      },
      {
        key: 'typeLabel',
        header: t('cabinet.txColumnType'),
        width: '14%',
        render: (row) => <span className="text-sm text-gray-600">{row.typeLabel}</span>,
      },
      {
        key: 'status',
        header: t('cabinet.txColumnStatus'),
        width: '12%',
        render: (row) => (
          <Badge variant={row.statusVariant} size="sm">
            {row.status}
          </Badge>
        ),
      },
      {
        key: 'createdAtSort',
        header: t('cabinet.txColumnDate'),
        width: '18%',
        sortable: true,
        render: (row) => <span className="text-sm text-gray-600 whitespace-nowrap">{row.createdAt}</span>,
      },
      {
        key: 'amount',
        header: t('cabinet.txColumnAmount'),
        width: '12%',
        align: 'right',
        sortable: true,
        render: (row) => (
          <span className="font-semibold text-gray-900 tabular-nums">{row.amountDisplay}</span>
        ),
      },
      {
        key: 'actions',
        header: '',
        width: '8%',
        align: 'center',
        render: (row) => {
          const canShowReceipt =
            row.isPersonalAccountTransaction &&
            (row.statusRaw === 'completed' || row.statusRaw === 'COMPLETED');

          if (!canShowReceipt) return null;

          return (
            <button
              type="button"
              onClick={() => handleDownloadReceipt(row.id)}
              disabled={downloadingReceiptId === row.id}
              className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-50"
              title={t('cabinet.txReceiptTitle')}
            >
              {downloadingReceiptId === row.id ? (
                <span className="w-4 h-4 block border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
              ) : (
                <ReceiptIcon />
              )}
            </button>
          );
        },
      },
    ],
    [t, downloadingReceiptId],
  );

  const emptyStateByFilter: Record<TransactionFilter, { title: string; description: string }> = {
    all: {
      title: t('cabinet.txEmptyAllTitle'),
      description: t('cabinet.txEmptyAllDesc'),
    },
    personal_account: {
      title: t('cabinet.txEmptyPersonalTitle'),
      description: t('cabinet.txEmptyPersonalDesc'),
    },
    packages_promotions: {
      title: t('cabinet.txEmptyPackagesTitle'),
      description: t('cabinet.txEmptyPackagesDesc'),
    },
  };
  const { title: emptyTitle, description: emptyDescription } = emptyStateByFilter[filter];
  const emptyState = (
    <EmptyState
      icon={EmptyStateIcons.document}
      title={emptyTitle}
      description={emptyDescription}
      size="sm"
    />
  );

  return (
    <div className="border-t border-gray-200 pt-6 mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('cabinet.transactionsHistory')}</h3>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('cabinet.transactionsFilterAria')}>
          <Button
            variant={filter === 'all' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('all')}
            aria-pressed={filter === 'all'}
          >
            {t('cabinet.allTransactionsFilter')}
          </Button>
          <Button
            variant={filter === 'personal_account' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('personal_account')}
            aria-pressed={filter === 'personal_account'}
          >
            {t('cabinet.personalAccountFilter')}
          </Button>
          <Button
            variant={filter === 'packages_promotions' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('packages_promotions')}
            aria-pressed={filter === 'packages_promotions'}
          >
            {t('cabinet.packagesAndPlacementsFilter')}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}

      <DataTable<TransactionRow>
        data={pagedRows}
        columns={columns}
        rowKey="id"
        isLoading={loading}
        loadingRows={6}
        emptyState={emptyState}
        striped
        hoverable
        size="md"
        sortState={sortState}
        onSortChange={setSortState}
        className="border border-gray-200 rounded-lg"
      />

      {rows.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-center mt-4">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            disabled={loading}
            size="sm"
          />
        </div>
      )}
    </div>
  );
}
