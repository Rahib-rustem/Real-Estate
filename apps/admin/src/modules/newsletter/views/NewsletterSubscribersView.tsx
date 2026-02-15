import { useState, useEffect, useMemo } from 'react';
import * as api from '../../../lib/api';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { ConfirmModal, Button, DataTable, PageHeader, Badge, Card, Input, Checkbox, ApproveIcon, DeleteIcon, RefreshIcon } from '../../../shared/components';
import type { Column } from '../../../shared/components/DataTable';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { getApiErrorMessage } from '../../../shared/utils/apiError';

interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  isVerified: boolean;
  subscriptionSource?: string;
  createdAt: string;
  updatedAt: string;
  unsubscribedAt?: string;
  verifiedAt?: string;
}

interface NewsletterStats {
  total: number;
  active: number;
  verified: number;
  unsubscribed: number;
}

export function NewsletterSubscribersView() {
  const { t } = useI18n();
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [stats, setStats] = useState<NewsletterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const deleteModal = useConfirmModal();
  const approveModal = useConfirmModal();
  const [selectedSubscriber, setSelectedSubscriber] = useState<NewsletterSubscriber | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  useEffect(() => {
    loadSubscribers();
    loadStats();
  }, [activeOnly]);

  const loadSubscribers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getNewsletterSubscribers(activeOnly);
      setSubscribers(response);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('admin.failedToLoadSubscribers'));
      if (!errorMessage) return;
      setError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await api.getNewsletterStats();
      setStats(response);
    } catch (err: any) {
      console.error('Failed to load stats:', err);
    }
  };

  const handleDelete = async () => {
    if (!selectedSubscriber) return;

    try {
      setDeleting(true);
      await api.deleteNewsletterSubscriber(selectedSubscriber.id);
      showToast(t('admin.subscriberDeleted'), 'success');
      deleteModal.close();
      setSelectedSubscriber(null);
      loadSubscribers();
      loadStats();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('admin.failedToDeleteSubscriber'));
      if (errorMessage) {
        showToast(errorMessage, 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedSubscriber) return;

    try {
      setApprovingId(selectedSubscriber.id);
      await api.approveNewsletterSubscriber(selectedSubscriber.id);
      showToast(t('admin.subscriberApproved'), 'success');
      approveModal.close();
      setSelectedSubscriber(null);
      loadSubscribers();
      loadStats();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('admin.failedToApproveSubscriber'));
      if (errorMessage) {
        showToast(errorMessage, 'error');
      }
    } finally {
      setApprovingId(null);
    }
  };

  const columns: Column<NewsletterSubscriber>[] = useMemo(() => [
    {
      key: 'email',
      label: t('admin.email'),
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, subscriber) => (
        <div className="flex items-center gap-2">
          <Badge variant={subscriber.isActive ? 'success' : 'gray'}>
            {subscriber.isActive ? t('admin.active') : t('admin.inactive')}
          </Badge>
          {subscriber.isVerified && (
            <Badge variant="info">{t('admin.verified')}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'subscriptionSource',
      label: t('admin.source'),
      render: (value) => value || t('common.notAvailable'),
    },
    {
      key: 'createdAt',
      label: t('admin.subscribed'),
      render: (value) => new Date(value).toLocaleDateString(),
      sortable: true,
    },
    {
      key: 'actions',
      label: t('admin.actions'),
      render: (_, subscriber) => (
        <div className="flex items-center gap-2">
          {!subscriber.isVerified && (
            <Button
              variant="success"
              size="sm"
              onClick={() => {
                setSelectedSubscriber(subscriber);
                approveModal.open();
              }}
              disabled={approvingId === subscriber.id}
              icon={<ApproveIcon className="w-4 h-4" />}
            >
              {t('admin.approve')}
            </Button>
          )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedSubscriber(subscriber);
                deleteModal.open();
              }}
              icon={<DeleteIcon className="w-4 h-4" />}
            >
            {t('admin.delete')}
          </Button>
        </div>
      ),
    },
  ], [t, approvingId]);

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.newsletterSubscribers')}
        description={t('admin.newsletterSubscribersDescription')}
      />

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{t('admin.totalSubscribers')}</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{t('admin.activeSubscribers')}</p>
                <p className="mt-2 text-3xl font-bold text-green-600">{stats.active}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{t('admin.verifiedSubscribers')}</p>
                <p className="mt-2 text-3xl font-bold text-indigo-600">{stats.verified}</p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{t('admin.unsubscribed')}</p>
                <p className="mt-2 text-3xl font-bold text-gray-600">{stats.unsubscribed}</p>
              </div>
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              type="text"
              placeholder={t('admin.searchByEmail')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-4">
            <Checkbox
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
              label={t('admin.activeOnly')}
              className="items-center"
            />
            <Button variant="secondary" size="sm" icon={<RefreshIcon className="w-4 h-4" />} onClick={loadSubscribers}>
              {t('admin.refresh')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Subscribers Table */}
      <DataTable
        columns={columns}
        data={subscribers}
        loading={loading}
        error={error}
        onRetry={loadSubscribers}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('admin.searchByEmail')}
        enableSavedViews={true}
        viewStorageKey="admin-newsletter-subscribers"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('admin.noSubscribersFound')}
        emptyDescription={searchTerm ? t('admin.tryAdjustingSearch') : t('admin.noSubscribersAdded')}
      />

      {/* Approve Confirmation Modal */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={() => {
          approveModal.close();
          setSelectedSubscriber(null);
        }}
        onConfirm={handleApprove}
        type="approve"
        title={t('admin.approveSubscriber')}
        message={t('admin.confirmApproveSubscriber')}
        confirmText={t('admin.yesApprove')}
        cancelText={t('admin.cancel')}
        isLoading={approvingId === selectedSubscriber?.id}
        details={
          selectedSubscriber ? (
            <>
              <p className="text-sm text-gray-600 mb-2">
                <span className="font-medium">{t('admin.email')}:</span> {selectedSubscriber.email}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">{t('admin.subscribed')}:</span>{' '}
                {new Date(selectedSubscriber.createdAt).toLocaleDateString()}
              </p>
            </>
          ) : null
        }
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
          setSelectedSubscriber(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('admin.deleteSubscriber')}
        message={t('admin.confirmDeleteSubscriberWarning')}
        confirmText={t('admin.yesDelete')}
        cancelText={t('admin.cancel')}
        isLoading={deleting}
        details={
          selectedSubscriber ? (
            <p className="text-sm text-gray-700">
              {t('admin.confirmDeleteSubscriber', { email: selectedSubscriber.email })}
            </p>
          ) : null
        }
      />
    </div>
  );
}
