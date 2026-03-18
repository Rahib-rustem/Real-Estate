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
import { TRANSACTION_STATUS_LABELS } from '@/shared/constants/transactions';
import type { TransactionFilter } from '../hooks/useTransactions';
import { useToast } from '@/shared/contexts/ToastContext';

const TYPE_LABELS: Record<string, string> = {
  top_up: 'Balans artırma',
  purchase: 'Xərc',
  refund: 'Geri qaytarma',
  refunded: 'Geri qaytarma',
  promotion_purchase: 'Promosiya',
  entity_published: 'Səhifə dərc edildi',
  entity_unpublished: 'Səhifə deaktiv edildi',
};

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

const EXTRA_STATUS_LABELS: Record<string, string> = {
  cancelled: 'Ləğv edilib',
};

function getStatusLabel(status: string): string {
  return (
    EXTRA_STATUS_LABELS[status] ||
    EXTRA_STATUS_LABELS[status.toLowerCase()] ||
    TRANSACTION_STATUS_LABELS[status] ||
    TRANSACTION_STATUS_LABELS[status.toUpperCase()] ||
    status ||
    '—'
  );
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

function toRow(t: Transaction | PersonalAccountTransaction): TransactionRow {
  const type = 'type' in t ? String((t as { type?: string }).type || '') : '';

  // Handle entity status events specially
  const isEntityStatusEvent = type === 'entity_published' || type === 'entity_unpublished';

  let desc: string;
  if (isEntityStatusEvent) {
    const actorType = (t as any).actorType;
    const actorName = (t as any).actorName;
    const actorLabel = actorType === 'admin' ? 'Admin' : 'İstifadəçi';
    desc = actorName ? `${actorLabel}: ${actorName}` : actorLabel;
  } else {
    desc =
      'listing' in t && t.listing
        ? t.listing.title || 'Elan silinib'
        : 'description' in t && t.description
          ? t.description
          : 'Əməliyyat';
  }

  const typeLabel =
    TYPE_LABELS[type] ||
    (type.toLowerCase().includes('refund') ? 'Geri qaytarma' : type ? 'Əməliyyat' : '—');
  const status = 'status' in t ? String((t as { status?: string }).status ?? '') : '';
  const statusNorm = status.toLowerCase();
  const statusVariant =
    STATUS_BADGE_VARIANT[status] ?? STATUS_BADGE_VARIANT[statusNorm] ?? 'default';
  const amount =
    typeof (t as { amount?: number | string }).amount === 'string'
      ? parseFloat((t as { amount: string }).amount)
      : (t as { amount?: number }).amount ?? 0;
  const currency = 'currency' in t ? String((t as { currency?: string }).currency ?? '') : '₼';
  const currencyDisplay = !currency || currency === 'AZN' ? '₼' : currency;
  const createdAt = new Date(t.createdAt).toLocaleDateString('az-AZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const createdAtSort = new Date(t.createdAt).getTime();

  // Check if it's a personal account transaction (has type field with top_up, purchase, or refund)
  const isPersonalAccountTransaction = ['top_up', 'purchase', 'refund'].includes(type);

  return {
    id: t.id,
    description: desc,
    typeLabel,
    status: getStatusLabel(status),
    statusVariant,
    createdAt,
    createdAtSort,
    amount,
    amountDisplay: isEntityStatusEvent ? '—' : `${amount.toFixed(2)} ${currencyDisplay}`,
    currency: currencyDisplay,
    shortId: t.id.substring(0, 8),
    type,
    statusRaw: status,
    isPersonalAccountTransaction,
  };
}

export interface TransactionsTableProps {
  transactions: (Transaction | PersonalAccountTransaction)[];
  loading: boolean;
  error: string;
  filter: TransactionFilter;
  onFilterChange: (filter: TransactionFilter) => void;
}

// Receipt icon SVG component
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
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [sortState, setSortState] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'createdAtSort',
    direction: 'desc',
  });
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const pageSize = 10;

  const handleDownloadReceipt = async (transactionId: string) => {
    try {
      setDownloadingReceiptId(transactionId);
      const receipt = await getTransactionReceipt(transactionId);

      if (receipt.html) {
        // Open receipt in a new window for printing
        const printWindow = window.open('', '_blank', 'width=500,height=700');
        if (printWindow) {
          printWindow.document.write(receipt.html);
          printWindow.document.close();
        }
      }
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Qəbz yüklənə bilmədi'), 'error');
    } finally {
      setDownloadingReceiptId(null);
    }
  };
  const rawRows = useMemo(() => transactions.map(toRow), [transactions]);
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

  const columns: Column<TransactionRow>[] = [
    {
      key: 'description',
      header: 'Təsvir',
      width: '32%',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate" title={row.description}>
            {row.description}
          </p>
          <span
            className="text-xs text-gray-500 tabular-nums"
            title={`Əməliyyat ID: ${row.id}`}
          >
            {row.shortId}…
          </span>
        </div>
      ),
    },
    {
      key: 'typeLabel',
      header: 'Növ',
      width: '14%',
      render: (row) => (
        <span className="text-sm text-gray-600">{row.typeLabel}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '12%',
      render: (row) => (
        <Badge variant={row.statusVariant} size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'createdAtSort',
      header: 'Tarix',
      width: '18%',
      sortable: true,
      render: (row) => (
        <span className="text-sm text-gray-600 whitespace-nowrap">{row.createdAt}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Məbləğ',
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
        // Only show receipt button for completed personal account transactions
        const canShowReceipt =
          row.isPersonalAccountTransaction &&
          (row.statusRaw === 'completed' || row.statusRaw === 'COMPLETED');

        if (!canShowReceipt) return null;

        return (
          <button
            onClick={() => handleDownloadReceipt(row.id)}
            disabled={downloadingReceiptId === row.id}
            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-50"
            title="Qəbz"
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
  ];

  const emptyStateByFilter: Record<TransactionFilter, { title: string; description: string }> = {
    all: {
      title: 'Əməliyyat yoxdur',
      description: 'Hal hazırda sizin əməliyyatınız görünmür.',
    },
    personal_account: {
      title: 'Şəxsi hesab əməliyyatı yoxdur',
      description: 'Balans artırdıqda və ya balansdan ödəniş etdikdə burada görünəcək.',
    },
    packages_promotions: {
      title: 'Paket və yerləşdirmə əməliyyatı yoxdur',
      description:
        'Promosiya alındıqda, paket alındıqda və ya biznes səhifəsi dərc/deaktiv edildikdə burada görünəcək.',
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
        <h3 className="text-lg font-semibold text-gray-900">Əməliyyat tarixçəsi</h3>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Əməliyyat filteri">
          <Button
            variant={filter === 'all' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('all')}
            aria-pressed={filter === 'all'}
          >
            Bütün əməliyyatlar
          </Button>
          <Button
            variant={filter === 'personal_account' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('personal_account')}
            aria-pressed={filter === 'personal_account'}
          >
            Şəxsi hesab
          </Button>
          <Button
            variant={filter === 'packages_promotions' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => onFilterChange('packages_promotions')}
            aria-pressed={filter === 'packages_promotions'}
          >
            Paketlər və yerləşdirmələr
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
