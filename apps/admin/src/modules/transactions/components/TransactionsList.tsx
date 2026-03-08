import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useGetAllTransactionsQuery,
  useLazyGetAllTransactionsQuery,
  useProcessRefundMutation,
  type Transaction,
} from '@/api/transactionsApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button, Badge, Card, DataTable, Select, Input, Modal, SegmentedControl, type Column, RefreshIcon, DownloadIcon } from '@/shared/components';
import { downloadCSV, type ExportColumn } from '@/shared/utils/export';
import { formatDate, formatDateOnly } from '@/shared/utils/date';
import { usePagedQuery } from '@/shared/hooks/usePagedQuery';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

function RefundModal({
  transaction,
  onClose,
  onSuccess,
}: {
  transaction: Transaction;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [processRefund] = useProcessRefundMutation();
  const [refundType, setRefundType] = useState<'full' | 'partial'>('full');
  const [amount, setAmount] = useState(transaction.amount);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async () => {
    try {
      setProcessing(true);
      await processRefund({
        transactionId: transaction.id,
        refundData: {
          amount: refundType === 'full' ? transaction.amount : amount,
          reason,
          notes,
        },
      }).unwrap();
      onSuccess();
    } catch (error) {
      console.error('Error processing refund:', error);
      alert(t('admin.failedToProcessRefund'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('admin.processRefund')}
      size="md"
      footer={(
        <div className="flex gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={processing}
            className="flex-1"
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={processing || !reason}
            isLoading={processing}
            className="flex-1"
          >
            {t('admin.processRefundButton')}
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.refundType')}</label>
          <SegmentedControl
            value={refundType}
            onChange={(value) => setRefundType(value as 'full' | 'partial')}
            options={[
              { value: 'full', label: `${t('admin.fullRefund')} (${transaction.amount} ${transaction.currency})` },
              { value: 'partial', label: t('admin.partialRefund') },
            ]}
            className="w-full"
          />
        </div>

        {refundType === 'partial' && (
          <Input
            label={`${t('admin.amount')} (${t('admin.max')}: ${transaction.amount} ${transaction.currency})`}
            type="number"
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value))}
            max={transaction.amount}
            min={0}
            step="0.01"
          />
        )}

        <Select
          label={t('admin.reason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          options={[
            { value: '', label: t('admin.selectReason') },
            { value: 'customer_request', label: t('admin.customerRequest') },
            { value: 'service_issue', label: t('admin.serviceIssue') },
            { value: 'duplicate_charge', label: t('admin.duplicateCharge') },
            { value: 'other', label: t('admin.other') },
          ]}
        />

        <Input
          label={`${t('admin.additionalNotes')} (${t('common.optional')})`}
          type="textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder={`${t('admin.additionalNotes')}...`}
        />
      </div>
    </Modal>
  );
}

export function TransactionsList() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [highlightedTxId, setHighlightedTxId] = useState<string | null>(null);
  const highlightHandled = useRef(false);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    startDate: '',
    endDate: '',
  });
  const debouncedSearch = useDebouncedValue(filters.search, 300);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading: loading, error: queryError, refetch } = useGetAllTransactionsQuery({
    page,
    limit: pageSize,
    status: filters.status || undefined,
    search: debouncedSearch,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
  });
  const [fetchTransactionsForExport] = useLazyGetAllTransactionsQuery();
  const transactions = data?.data ?? [];
  const total = data?.total ?? 0;
  const error = queryError ? getApiErrorMessage(queryError, t('errors.generic')) : null;

  useEffect(() => {
    setPage(1);
  }, [filters.status, filters.search, filters.startDate, filters.endDate]);

  // Auto-highlight transaction row when navigating with ?txId= query param (from notifications)
  useEffect(() => {
    const targetTxId = searchParams.get('txId');
    if (!targetTxId || loading || highlightHandled.current) return;

    highlightHandled.current = true;
    setHighlightedTxId(targetTxId);

    // Remove the query param and clear highlight after a delay
    searchParams.delete('txId');
    setSearchParams(searchParams, { replace: true });

    const timer = setTimeout(() => setHighlightedTxId(null), 3000);
    return () => clearTimeout(timer);
  }, [loading, transactions, searchParams]);

  const statusVariants: Record<string, 'success' | 'warning' | 'info' | 'error' | 'primary' | 'gray'> = {
    COMPLETED: 'success',
    PENDING: 'warning',
    PROCESSING: 'info',
    FAILED: 'error',
    REFUNDED: 'primary',
  };

  const getStatusVariant = (status: string) => statusVariants[status] || 'gray';

  const handleRefundClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowRefundModal(true);
  };

  const exportColumns: ExportColumn<Transaction>[] = [
    { key: 'createdAt', label: t('common.date'), render: (_, txn) => formatDate(txn.createdAt) },
    { key: 'id', label: t('admin.transactionId') },
    { key: 'customer', label: t('admin.user'), render: (_, txn) => `${(txn.customer as { profileData?: { firstName?: string }; mobileNumber?: string })?.profileData?.firstName || ''} ${(txn.customer as { mobileNumber?: string })?.mobileNumber || ''}`.trim() },
    { key: 'amount', label: t('admin.amount'), render: (_, txn) => `${txn.amount} ${txn.currency}` },
    { key: 'status', label: t('admin.status') },
    { key: 'listing', label: t('admin.listing'), render: (_, txn) => (txn.listing as { title?: string })?.title || '-' },
    { key: 'paymentMethod', label: t('admin.paymentMethod'), render: (_, txn) => (txn as { paymentMethod?: string }).paymentMethod || '-' },
  ];

  async function handleExport() {
    try {
      setExporting(true);
      const allTransactions: Transaction[] = [];
      let currentPage = 1;
      let hasMore = true;

      while (hasMore) {
        const result = await fetchTransactionsForExport({
          page: currentPage,
          limit: 100,
          status: filters.status || undefined,
          search: debouncedSearch,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        });
        const pageData = result.data;
        const pageTransactions = pageData?.data || [];
        allTransactions.push(...pageTransactions);
        hasMore = pageTransactions.length === 100 && currentPage < (pageData?.totalPages || 1);
        currentPage++;
      }

      const filename = `transactions-${filters.status || 'all'}-${new Date().toISOString().split('T')[0]}`;
      downloadCSV(allTransactions, exportColumns, filename);
    } catch (err: any) {
      console.error('Export error:', err);
    } finally {
      setExporting(false);
    }
  }

  const columns: Column<Transaction>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, transaction) => (
        <div className="text-sm text-gray-900">{formatDateOnly(transaction.createdAt)}</div>
      ),
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.transactionId'),
      render: (_, transaction) => (
        <div className="text-sm font-mono text-gray-600">{transaction.id.substring(0, 8)}...</div>
      ),
    },
    {
      key: 'customer',
      label: t('admin.user'),
      render: (_, transaction) => (
        <div>
          <div className="text-sm text-gray-900">
            {(transaction.customer as { profileData?: { firstName?: string } })?.profileData?.firstName || t('admin.nA')}
          </div>
          <div className="text-xs text-gray-500">{(transaction.customer as { mobileNumber?: string })?.mobileNumber || '-'}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: t('admin.amount'),
      render: (_, transaction) => (
        <div className="text-sm font-medium text-gray-900">
          {transaction.amount} {transaction.currency}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, transaction) => (
        <Badge variant={getStatusVariant(transaction.status)}>
          {transaction.status}
        </Badge>
      ),
    },
    {
      key: 'listing',
      label: t('admin.listing'),
      render: (_, transaction) => (
        transaction.listing ? (
          <div>
            <div className="text-sm text-gray-900">{(transaction.listing as { title?: string })?.title ?? '-'}</div>
            <div className="text-xs text-gray-500">ID: {transaction.listingId?.substring(0, 8)}</div>
          </div>
        ) : (
          <div className="text-sm text-gray-500">-</div>
        )
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, transaction) => (
        transaction.status === 'COMPLETED' ? (
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshIcon className="w-4 h-4" />}
            onClick={() => handleRefundClick(transaction)}
          >
            {t('admin.refund')}
          </Button>
        ) : (
          <span className="text-xs text-gray-400">{t('admin.nA')}</span>
        )
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="flex justify-end mb-4">
          <Button
            variant="ghost"
            size="sm"
            icon={<DownloadIcon className="w-4 h-4" />}
            onClick={handleExport}
            disabled={exporting}
            disabledReason={t('common.processing')}
            isLoading={exporting}
          >
            {t('common.export')}
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label={t('admin.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[
              { value: '', label: t('admin.allStatuses') },
              { value: 'COMPLETED', label: t('admin.completed') },
              { value: 'PENDING', label: t('admin.pending') },
              { value: 'PROCESSING', label: t('admin.processing') },
              { value: 'FAILED', label: t('admin.failed') },
              { value: 'REFUNDED', label: t('admin.refunded') },
            ]}
          />
          <Input
            label={t('common.search')}
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder={`${t('admin.transactionId')}, ${t('admin.user').toLowerCase()}...`}
          />
          <Input
            label={t('admin.startDate')}
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          />
          <Input
            label={t('admin.endDate')}
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          />
        </div>
      </Card>

      <div className="space-y-2">
        <DataTable
          columns={columns}
          data={transactions}
          loading={loading}
          error={error}
          onRetry={refetch}
          enableSavedViews={true}
          viewStorageKey="admin-transactions"
          showLastUpdated={true}
          emptyTitle={t('admin.noTransactionsFound')}
          emptyDescription={t('admin.noTransactionsDescription')}
          rowKey={(row) => row.id}
          rowClassName={(row) =>
            highlightedTxId === row.id
              ? 'bg-blue-50 ring-2 ring-blue-400 ring-inset transition-all duration-500'
              : ''
          }
          pagination={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (nextLimit) => {
              setPageSize(nextLimit);
              setPage(1);
            },
          }}
        />
      </div>

      {showRefundModal && selectedTransaction && (
        <RefundModal
          transaction={selectedTransaction}
          onClose={() => {
            setShowRefundModal(false);
            setSelectedTransaction(null);
          }}
          onSuccess={() => {
            refetch();
            setShowRefundModal(false);
            setSelectedTransaction(null);
          }}
        />
      )}
    </div>
  );
}
