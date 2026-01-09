import { useState, useEffect } from 'react';
import {
  getAllTransactions,
  getTransactionAnalytics,
  getAllRefunds,
  getAllDisputes,
  processRefund,
  assignDispute,
  updateDisputeNotes,
  resolveDispute,
  getDisputeStatistics,
  Transaction,
  Refund,
  TransactionDispute,
  TransactionAnalytics,
} from '../lib/api';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Badge, Card, DataTable, ConfirmModal, Select, EmptyState, Skeleton, Input, Modal, Tabs, type Column, ViewIcon, FilterIcon, RefreshIcon, ChevronLeftIcon, ChevronRightIcon, EditIcon, CheckIcon, XIcon, SaveIcon, DownloadIcon } from '../components';
import { downloadCSV, type ExportColumn } from '../utils/export';

type TabType = 'list' | 'analytics' | 'refunds' | 'disputes';

export function Transactions() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('list');

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.transactions')}
        description={t('admin.transactionsDescription')}
      />

      {/* Tab Navigation */}
      <Tabs
        tabs={[
          { id: 'list', label: t('admin.transactionsTab') },
          { id: 'analytics', label: t('admin.analyticsTab') },
          { id: 'refunds', label: t('admin.refundsTab') },
          { id: 'disputes', label: t('admin.disputesTab') },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as TabType)}
      />

      {/* Tab Content */}
      {activeTab === 'list' && <TransactionsList />}
      {activeTab === 'analytics' && <TransactionsAnalytics />}
      {activeTab === 'refunds' && <RefundsManagement />}
      {activeTab === 'disputes' && <DisputesManagement />}
    </div>
  );
}

// Transactions List Tab
function TransactionsList() {
  const { t } = useI18n();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    startDate: '',
    endDate: '',
  });
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, [page, filters]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await getAllTransactions({
        page,
        limit: 20,
        ...filters,
      });
      setTransactions(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const statusStyles = {
      COMPLETED: 'bg-green-100 text-green-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      PROCESSING: 'bg-indigo-100 text-indigo-800',
      FAILED: 'bg-red-100 text-red-800',
      REFUNDED: 'bg-purple-100 text-purple-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusStyles[status as keyof typeof statusStyles] || 'bg-gray-100 text-gray-800'}`}>
        {status}
      </span>
    );
  };

  const handleRefundClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowRefundModal(true);
  };

  const exportColumns: ExportColumn<Transaction>[] = [
    { key: 'createdAt', label: t('common.date'), render: (_, txn) => formatDate(txn.createdAt) },
    { key: 'id', label: t('admin.transactionId') },
    { key: 'customer', label: t('admin.user'), render: (_, txn) => `${txn.customer?.profileData?.firstName || ''} ${txn.customer?.mobileNumber || ''}`.trim() },
    { key: 'amount', label: t('admin.amount'), render: (_, txn) => `${txn.amount} ${txn.currency}` },
    { key: 'status', label: t('admin.status') },
    { key: 'listing', label: t('admin.listing'), render: (_, txn) => txn.listing?.title || '-' },
    { key: 'paymentMethod', label: t('admin.paymentMethod'), render: (_, txn) => txn.paymentMethod || '-' },
  ];

  async function handleExport() {
    try {
      setExporting(true);
      const allTransactions: Transaction[] = [];
      let currentPage = 1;
      let hasMore = true;
      
      while (hasMore) {
        const response = await getAllTransactions({
          page: currentPage,
          limit: 100,
          ...filters,
        });
        const pageTransactions = response.data || [];
        allTransactions.push(...pageTransactions);
        hasMore = pageTransactions.length === 100 && currentPage < (response.totalPages || 1);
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

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex justify-end mb-4">
          <Button
            variant="ghost"
            size="sm"
            icon={<DownloadIcon className="w-4 h-4" />}
            onClick={handleExport}
            disabled={exporting}
            isLoading={exporting}
          >
            {t('common.export')}
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.status')}</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('admin.allStatuses')}</option>
              <option value="COMPLETED">{t('admin.completed')}</option>
              <option value="PENDING">{t('admin.pending')}</option>
              <option value="PROCESSING">{t('admin.processing')}</option>
              <option value="FAILED">{t('admin.failed')}</option>
              <option value="REFUNDED">{t('admin.refunded')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.search')}</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder={t('admin.transactionId') + ', ' + t('admin.user').toLowerCase() + '...'}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.startDate')}</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.endDate')}</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">{t('admin.loadingTransactions')}</div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-gray-500">{t('admin.noTransactionsFound')}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.date')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.transactionId')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.user')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.amount')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.status')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('admin.listing')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(transaction.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                        {transaction.id.substring(0, 8)}...
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {transaction.customer?.profileData?.firstName || t('admin.nA')}
                        <div className="text-xs text-gray-500">
                          {transaction.customer?.mobileNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {transaction.amount} {transaction.currency}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(transaction.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {transaction.listing ? (
                          <div>
                            {transaction.listing.title}
                            <div className="text-xs text-gray-500">ID: {transaction.listingId?.substring(0, 8)}</div>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {transaction.status === 'COMPLETED' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<RefreshIcon className="w-4 h-4" />}
                            onClick={() => handleRefundClick(transaction)}
                          >
                            {t('admin.refund')}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
              <div className="text-sm text-gray-700">
                Showing <span className="font-medium">{(page - 1) * 20 + 1}</span> to{' '}
                <span className="font-medium">{Math.min(page * 20, total)}</span> of{' '}
                <span className="font-medium">{total}</span> results
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Refund Modal */}
      {showRefundModal && selectedTransaction && (
        <RefundModal
          transaction={selectedTransaction}
          onClose={() => {
            setShowRefundModal(false);
            setSelectedTransaction(null);
          }}
          onSuccess={() => {
            fetchTransactions();
            setShowRefundModal(false);
            setSelectedTransaction(null);
          }}
        />
      )}
    </div>
  );
}

// Refund Modal Component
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
  const [refundType, setRefundType] = useState<'full' | 'partial'>('full');
  const [amount, setAmount] = useState(transaction.amount);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async () => {
    try {
      setProcessing(true);
      await processRefund(transaction.id, {
        amount: refundType === 'full' ? transaction.amount : amount,
        reason,
        notes,
      });
      onSuccess();
    } catch (error) {
      console.error('Error processing refund:', error);
      alert('Failed to process refund');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">{t('admin.processRefund')}</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.refundType')}</label>
            <select
              value={refundType}
              onChange={(e) => setRefundType(e.target.value as 'full' | 'partial')}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="full">{t('admin.fullRefund')} ({transaction.amount} {transaction.currency})</option>
              <option value="partial">{t('admin.partialRefund')}</option>
            </select>
          </div>

          {refundType === 'partial' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin.amount')} ({t('admin.max')}: {transaction.amount} {transaction.currency})
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value))}
                max={transaction.amount}
                min={0}
                step="0.01"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.reason')}</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('admin.selectReason')}</option>
              <option value="customer_request">{t('admin.customerRequest')}</option>
              <option value="service_issue">{t('admin.serviceIssue')}</option>
              <option value="duplicate_charge">{t('admin.duplicateCharge')}</option>
              <option value="other">{t('admin.other')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.additionalNotes')} ({t('common.optional')})</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder={t('admin.additionalNotes') + '...'}
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            disabled={processing}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={processing || !reason}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {processing ? t('admin.processing') + '...' : t('admin.processRefundButton')}
          </button>
        </div>
      </div>
    </div>
  );
}

// Analytics Tab
function TransactionsAnalytics() {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<TransactionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await getTransactionAnalytics(dateRange.startDate, dateRange.endDate);
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton variant="card" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
        <Skeleton variant="card" />
        <Skeleton variant="card" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <EmptyState
        title={t('admin.noAnalyticsData')}
        description={t('admin.noAnalyticsDataDescription')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <Card padding="md">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('admin.startDate')}
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
          />
          <Input
            label={t('admin.endDate')}
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
          />
        </div>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title={t('admin.totalRevenue')}
          value={`${analytics.totalRevenue.toFixed(2)} AZN`}
          icon="💰"
          color="blue"
        />
        <StatCard
          title={t('admin.netRevenue')}
          value={`${analytics.netRevenue.toFixed(2)} AZN`}
          icon="📊"
          color="green"
        />
        <StatCard
          title={t('admin.totalTransactions')}
          value={analytics.totalTransactions.toString()}
          icon="📝"
          color="purple"
        />
        <StatCard
          title={t('admin.avgTransaction')}
          value={`${analytics.averageTransactionValue.toFixed(2)} AZN`}
          icon="💳"
          color="yellow"
        />
      </div>

      {/* Status Breakdown */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.transactionStatusBreakdown')}</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(analytics.statusBreakdown).map(([status, count]) => (
            <div key={status} className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{count}</div>
              <div className="text-xs text-gray-500 uppercase mt-1">{status}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Success Rate */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.successRate')}</h3>
        <div className="text-center">
          <div className="text-5xl font-bold text-green-600">{analytics.successRate}</div>
          <div className="text-sm text-gray-500 mt-2">{t('admin.ofTransactionsCompleted')}</div>
        </div>
      </Card>
    </div>
  );
}

// Stat Card Component
function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: string;
  color: string;
}) {
  const colorClasses = {
    blue: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
  };

  return (
    <Card padding="md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`text-3xl p-3 rounded-lg ${colorClasses[color as keyof typeof colorClasses]}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

// Refunds Management Tab
function RefundsManagement() {
  const { t } = useI18n();
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchRefunds();
  }, [page, statusFilter]);

  const fetchRefunds = async () => {
    try {
      setLoading(true);
      const response = await getAllRefunds({
        page,
        limit: 20,
        status: statusFilter,
      });
      setRefunds(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error fetching refunds:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };


  const columns: Column<Refund>[] = [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, refund) => <div className="text-sm text-gray-900">{formatDate(refund.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.refundId'),
      render: (_, refund) => (
        <div className="text-sm font-mono text-gray-600">{refund.id.substring(0, 8)}...</div>
      ),
      sortable: true,
    },
    {
      key: 'transactionId',
      label: t('admin.transactionsTab'),
      render: (_, refund) => (
        <div className="text-sm font-mono text-gray-600">{refund.transactionId.substring(0, 8)}...</div>
      ),
    },
    {
      key: 'amount',
      label: t('admin.amount'),
      render: (_, refund) => (
        <div className="text-sm font-medium text-gray-900">{refund.amount} AZN</div>
      ),
      sortable: true,
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_, refund) => (
        <div>
          <div className="text-sm text-gray-900">{refund.reason}</div>
          {refund.notes && (
            <div className="text-xs text-gray-500 mt-1">{refund.notes}</div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, refund) => (
        <Badge
          variant={
            refund.status === 'COMPLETED' ? 'success' :
            refund.status === 'PENDING' ? 'warning' :
            refund.status === 'PROCESSING' ? 'info' :
            refund.status === 'FAILED' ? 'error' : 'gray'
          }
        >
          {refund.status}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'initiatedBy',
      label: t('admin.initiatedBy'),
      render: (_, refund) => (
        <div className="text-sm text-gray-900">
          {refund.initiatedBy?.profileData?.firstName || 'Admin'}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Filter */}
      <Card padding="md">
        <div className="flex gap-4">
          <div className="flex-1">
            <Select
              label={t('admin.status')}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: t('admin.allStatuses') },
                { value: 'PENDING', label: t('admin.pending') },
                { value: 'PROCESSING', label: t('admin.processing') },
                { value: 'COMPLETED', label: t('admin.completed') },
                { value: 'FAILED', label: t('admin.failed') },
                { value: 'CANCELLED', label: t('admin.cancelled') },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* Refunds Table */}
      {loading ? (
        <Skeleton variant="table" rows={5} columns={7} />
      ) : refunds.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noRefundsFound')}
        />
      ) : (
        <Card padding="none">
          <DataTable
            columns={columns}
            data={refunds}
            loading={loading}
            filterable={true}
            searchable={true}
            searchPlaceholder={t('common.search')}
          />
          {/* Pagination */}
          <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-700">
              {t('admin.showing')} <span className="font-medium">{(page - 1) * 20 + 1}</span> {t('admin.to')}{' '}
              <span className="font-medium">{Math.min(page * 20, total)}</span> {t('admin.of')}{' '}
              <span className="font-medium">{total}</span> {t('admin.results')}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={<ChevronLeftIcon className="w-4 h-4" />}
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                {t('admin.previous')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<ChevronRightIcon className="w-4 h-4" />}
                iconPosition="right"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
              >
                {t('admin.next')}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// Disputes Management Tab
function DisputesManagement() {
  const { t } = useI18n();
  const [disputes, setDisputes] = useState<TransactionDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedDispute, setSelectedDispute] = useState<TransactionDispute | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);

  useEffect(() => {
    fetchDisputes();
  }, [page, statusFilter]);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const response = await getAllDisputes({
        page,
        limit: 20,
        status: statusFilter,
      });
      setDisputes(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Error fetching disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDisputeClick = (dispute: TransactionDispute) => {
    setSelectedDispute(dispute);
    setShowDisputeModal(true);
  };

  const columns: Column<TransactionDispute>[] = [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, dispute) => <div className="text-sm text-gray-900">{formatDate(dispute.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.disputeId'),
      render: (_, dispute) => (
        <div className="text-sm font-mono text-gray-600">{dispute.id.substring(0, 8)}...</div>
      ),
      sortable: true,
    },
    {
      key: 'customer',
      label: t('admin.customer'),
      render: (_, dispute) => (
        <div>
          <div className="text-sm text-gray-900">
            {dispute.customer?.profileData?.firstName || t('admin.nA')}
          </div>
          <div className="text-xs text-gray-500">
            {dispute.customer?.mobileNumber}
          </div>
        </div>
      ),
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_, dispute) => (
        <div>
          <div className="font-medium text-sm text-gray-900">{dispute.reason}</div>
          <div className="text-xs text-gray-500 mt-1">{dispute.description}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, dispute) => (
        <Badge
          variant={
            dispute.status === 'RESOLVED' ? 'success' :
            dispute.status === 'INVESTIGATING' ? 'info' :
            dispute.status === 'REJECTED' ? 'error' : 'warning'
          }
        >
          {dispute.status}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'assignedTo',
      label: t('admin.assignedTo'),
      render: (_, dispute) => (
        <div className="text-sm text-gray-900">
          {dispute.assignedTo?.profileData?.firstName || t('admin.unassigned')}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_, dispute) => (
        <Button
          variant="ghost"
          size="sm"
          icon={<ViewIcon className="w-4 h-4" />}
          onClick={() => handleDisputeClick(dispute)}
        >
          {t('admin.viewDetails')}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Filter */}
      <Card padding="md">
        <div className="flex gap-4">
          <div className="flex-1">
            <Select
              label={t('admin.status')}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: t('admin.allStatuses') },
                { value: 'OPEN', label: t('admin.open') },
                { value: 'INVESTIGATING', label: t('admin.investigating') },
                { value: 'RESOLVED', label: t('admin.resolved') },
                { value: 'REJECTED', label: t('admin.rejected') },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* Disputes Table */}
      {loading ? (
        <Skeleton variant="table" rows={5} columns={7} />
      ) : disputes.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noDisputesFound')}
        />
      ) : (
        <Card padding="none">
          <DataTable
            columns={columns}
            data={disputes}
            loading={loading}
            filterable={true}
            searchable={true}
            searchPlaceholder={t('common.search')}
          />
          {/* Pagination */}
          <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-700">
              {t('admin.showing')} <span className="font-medium">{(page - 1) * 20 + 1}</span> {t('admin.to')}{' '}
              <span className="font-medium">{Math.min(page * 20, total)}</span> {t('admin.of')}{' '}
              <span className="font-medium">{total}</span> {t('admin.results')}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={<ChevronLeftIcon className="w-4 h-4" />}
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                {t('admin.previous')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<ChevronRightIcon className="w-4 h-4" />}
                iconPosition="right"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
              >
                {t('admin.next')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Dispute Detail Modal */}
      {showDisputeModal && selectedDispute && (
        <DisputeModal
          dispute={selectedDispute}
          onClose={() => {
            setShowDisputeModal(false);
            setSelectedDispute(null);
          }}
          onSuccess={() => {
            fetchDisputes();
            setShowDisputeModal(false);
            setSelectedDispute(null);
          }}
        />
      )}
    </div>
  );
}

// Dispute Modal Component
function DisputeModal({
  dispute,
  onClose,
  onSuccess,
}: {
  dispute: TransactionDispute;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [adminNotes, setAdminNotes] = useState(dispute.adminNotes || '');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState<'RESOLVED' | 'REJECTED'>('RESOLVED');
  const [issueRefund, setIssueRefund] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [processing, setProcessing] = useState(false);

  const handleAssign = async () => {
    try {
      setProcessing(true);
      await assignDispute(dispute.id);
      onSuccess();
    } catch (error) {
      console.error('Error assigning dispute:', error);
      alert('Failed to assign dispute');
    } finally {
      setProcessing(false);
    }
  };

  const handleUpdateNotes = async () => {
    try {
      setProcessing(true);
      await updateDisputeNotes(dispute.id, adminNotes);
      alert('Notes updated successfully');
    } catch (error) {
      console.error('Error updating notes:', error);
      alert('Failed to update notes');
    } finally {
      setProcessing(false);
    }
  };

  const handleResolve = async () => {
    try {
      setProcessing(true);
      await resolveDispute(dispute.id, {
        status: resolutionStatus,
        resolutionNotes,
        issueRefund,
        refundAmount: issueRefund ? refundAmount : undefined,
      });
      onSuccess();
    } catch (error) {
      console.error('Error resolving dispute:', error);
      alert('Failed to resolve dispute');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('admin.disputeDetails')}
      size="lg"
    >
      <div className="space-y-6">
        {/* Dispute Info */}
        <Card padding="md" className="bg-gray-50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm font-medium text-gray-500">{t('admin.customer')}:</span>
              <div className="text-sm text-gray-900">{dispute.customer?.profileData?.firstName || t('admin.nA')}</div>
              <div className="text-xs text-gray-500">{dispute.customer?.mobileNumber}</div>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">{t('admin.status')}:</span>
              <div className="mt-1">
                <Badge
                  variant={
                    dispute.status === 'RESOLVED' ? 'success' :
                    dispute.status === 'INVESTIGATING' ? 'info' :
                    dispute.status === 'REJECTED' ? 'error' : 'warning'
                  }
                >
                  {dispute.status}
                </Badge>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm font-medium text-gray-500">{t('admin.reason')}:</span>
            <div className="text-sm text-gray-900 mt-1">{dispute.reason}</div>
          </div>
          <div className="mt-2">
            <span className="text-sm font-medium text-gray-500">{t('common.description')}:</span>
            <div className="text-sm text-gray-900 mt-1">{dispute.description}</div>
          </div>
        </Card>

        {/* Assign to Me */}
        {dispute.status === 'OPEN' && !dispute.assignedToId && (
          <Button
            variant="primary"
            fullWidth
            icon={<CheckIcon className="w-4 h-4" />}
            onClick={handleAssign}
            disabled={processing}
            loading={processing}
          >
            {t('admin.assignToMe')}
          </Button>
        )}

        {/* Admin Notes */}
        <div>
          <Input
            label={t('admin.adminNotes')}
            type="textarea"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder={t('admin.addInternalNotes') + '...'}
            rows={3}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<SaveIcon className="w-4 h-4" />}
            onClick={handleUpdateNotes}
            disabled={processing}
            loading={processing}
            className="mt-2"
          >
            {t('admin.updateNotes')}
          </Button>
        </div>

        {/* Resolution */}
        {(dispute.status === 'OPEN' || dispute.status === 'INVESTIGATING') && (
          <div className="border-t border-gray-200 pt-6">
            <h4 className="font-medium text-gray-900 mb-4">{t('admin.resolveDispute')}</h4>

            <div className="space-y-4">
              <Select
                label={t('admin.resolution')}
                value={resolutionStatus}
                onChange={(e) => setResolutionStatus(e.target.value as 'RESOLVED' | 'REJECTED')}
                options={[
                  { value: 'RESOLVED', label: t('admin.approveCustomerClaim') },
                  { value: 'REJECTED', label: t('admin.denyCustomerClaim') },
                ]}
              />

              <Input
                label={t('admin.resolutionNotes')}
                type="textarea"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder={t('admin.explainResolution')}
                rows={3}
              />

              {resolutionStatus === 'RESOLVED' && (
                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="issueRefund"
                      checked={issueRefund}
                      onChange={(e) => setIssueRefund(e.target.checked)}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="issueRefund" className="ml-2 block text-sm text-gray-900">
                      {t('admin.issueRefundToCustomer')}
                    </label>
                  </div>

                  {issueRefund && (
                    <Input
                      label={t('admin.refundAmountAZN')}
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(parseFloat(e.target.value))}
                      min={0}
                      step="0.01"
                    />
                  )}
                </div>
              )}

              <Button
                variant="success"
                fullWidth
                icon={<CheckIcon className="w-4 h-4" />}
                onClick={handleResolve}
                disabled={processing || !resolutionNotes}
                loading={processing}
              >
                {t('admin.submitResolution')}
              </Button>
            </div>
          </div>
        )}

        {/* Resolution Info (if already resolved) */}
        {dispute.status === 'RESOLVED' || dispute.status === 'REJECTED' ? (
          <Card padding="md" className="bg-green-50 border-green-200">
            <h4 className="font-medium text-green-900 mb-2">{t('admin.resolution')}</h4>
            <div className="text-sm text-green-800">{dispute.resolutionNotes}</div>
            {dispute.resolvedAt && (
              <div className="text-xs text-green-600 mt-2">
                {t('admin.resolvedOn')} {new Date(dispute.resolvedAt).toLocaleString('az-AZ')}
              </div>
            )}
          </Card>
        ) : null}

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
          <Button
            variant="ghost"
            onClick={onClose}
          >
            {t('common.close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
