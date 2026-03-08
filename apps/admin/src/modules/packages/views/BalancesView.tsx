import { useState, useMemo } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useToast } from '@/shared/contexts/ToastContext';
import {
  PageHeader,
  Card,
  CardContent,
  Button,
  Badge,
  DataTable,
  Modal,
  Input,
  Select,
  Alert,
  Skeleton,
  Tabs,
  type Column,
  RefreshIcon,
  SaveIcon,
} from '@/shared/components';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { formatDateOnly } from '@/shared/utils/date';
import {
  useGetServiceBalancesQuery,
  useGetListingBalancesQuery,
  useGetBalanceAdjustmentsQuery,
  useAdjustServiceBalanceMutation,
  useAdjustListingBalanceMutation,
  type ServiceBalance,
  type ListingBalance,
  type BalanceAdjustment,
} from '@/api/packagesApi';

export function BalancesView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('service');
  const [error, setError] = useState<string | null>(null);

  const { data: serviceBalances = [], isLoading: loadingService, refetch: refetchService } = useGetServiceBalancesQuery();
  const { data: listingBalances = [], isLoading: loadingListing, refetch: refetchListing } = useGetListingBalancesQuery();
  const { data: adjustmentsData, isLoading: loadingAdjustments, refetch: refetchAdjustments } = useGetBalanceAdjustmentsQuery({ limit: 50 });
  const [adjustServiceBalance, { isLoading: adjustingService }] = useAdjustServiceBalanceMutation();
  const [adjustListingBalance, { isLoading: adjustingListing }] = useAdjustListingBalanceMutation();

  const loading = loadingService || loadingListing || loadingAdjustments;
  const adjusting = adjustingService || adjustingListing;
  const serviceBalancesList = Array.isArray(serviceBalances) ? serviceBalances : [];
  const listingBalancesList = Array.isArray(listingBalances) ? listingBalances : [];
  const adjustments = adjustmentsData?.data || [];

  const loadData = () => {
    refetchService();
    refetchListing();
    refetchAdjustments();
  };

  // Adjustment modal state
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustType, setAdjustType] = useState<'service' | 'listing'>('service');
  const [adjustForm, setAdjustForm] = useState({
    userId: '',
    entityType: 'agency',
    entityId: '',
    agencyId: '',
    amount: 0,
    reason: '',
  });

  const handleOpenAdjustModal = (type: 'service' | 'listing', balance?: ServiceBalance | ListingBalance) => {
    setAdjustType(type);
    if (type === 'service' && balance && 'userId' in balance) {
      setAdjustForm({
        userId: balance.userId,
        entityType: balance.entityType,
        entityId: balance.entityId,
        agencyId: '',
        amount: 0,
        reason: '',
      });
    } else if (type === 'listing' && balance && 'agencyId' in balance) {
      setAdjustForm({
        userId: '',
        entityType: 'agency',
        entityId: '',
        agencyId: balance.agencyId,
        amount: 0,
        reason: '',
      });
    } else {
      setAdjustForm({
        userId: '',
        entityType: 'agency',
        entityId: '',
        agencyId: '',
        amount: 0,
        reason: '',
      });
    }
    setShowAdjustModal(true);
  };

  const handleAdjust = async () => {
    try {
      setError(null);

      if (adjustType === 'service') {
        await adjustServiceBalance({
          userId: adjustForm.userId,
          entityType: adjustForm.entityType,
          entityId: adjustForm.entityId,
          amount: adjustForm.amount,
          reason: adjustForm.reason,
        }).unwrap();
        showToast('Xidmət balansı yeniləndi', 'success');
      } else {
        await adjustListingBalance({
          agencyId: adjustForm.agencyId,
          amount: adjustForm.amount,
          reason: adjustForm.reason,
        }).unwrap();
        showToast('Elan limiti yeniləndi', 'success');
      }

      setShowAdjustModal(false);
      loadData();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    }
  };

  const serviceColumns: Column<ServiceBalance>[] = useMemo(
    () => [
      {
        key: 'user',
        label: 'İstifadəçi',
        render: (_, b) =>
          b.user ? `${b.user.firstName || ''} ${b.user.lastName || ''}`.trim() || b.user.mobileNumber : b.userId,
      },
      {
        key: 'entityType',
        label: 'Növ',
        render: (_, b) => (
          <Badge variant={b.entityType === 'agency' ? 'primary' : 'info'}>
            {b.entityType === 'agency' ? 'Agentlik' : 'Yaşayış kompleksi'}
          </Badge>
        ),
      },
      {
        key: 'balance',
        label: 'Balans',
        render: (_, b) => (
          <span className={`font-semibold ${b.balance > 0 ? 'text-green-600' : 'text-gray-500'}`}>
            {Number(b.balance).toFixed(2)} AZN
          </span>
        ),
      },
      {
        key: 'lastUpdated',
        label: 'Son yenilənmə',
        render: (_, b) => formatDateOnly(b.lastUpdated),
      },
      {
        key: 'actions',
        label: t('common.actions'),
        render: (_, b) => (
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleOpenAdjustModal('service', b)}
          >
            Düzəlt
          </Button>
        ),
      },
    ],
    [t]
  );

  const listingColumns: Column<ListingBalance>[] = useMemo(
    () => [
      {
        key: 'agency',
        label: 'Agentlik',
        render: (_, b) => b.agency?.name || b.agencyId,
      },
      {
        key: 'quota',
        label: 'Limit',
        render: (_, b) => b.quota,
      },
      {
        key: 'used',
        label: 'İstifadə edilib',
        render: (_, b) => b.used,
      },
      {
        key: 'remaining',
        label: 'Qalıq',
        render: (_, b) => {
          const remaining = b.quota - b.used;
          const variant = remaining <= 0 ? 'error' : remaining < 10 ? 'warning' : 'success';
          return <Badge variant={variant}>{remaining}</Badge>;
        },
      },
      {
        key: 'lastUpdated',
        label: 'Son yenilənmə',
        render: (_, b) => formatDateOnly(b.lastUpdated),
      },
      {
        key: 'actions',
        label: t('common.actions'),
        render: (_, b) => (
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleOpenAdjustModal('listing', b)}
          >
            Düzəlt
          </Button>
        ),
      },
    ],
    [t]
  );

  const adjustmentColumns: Column<BalanceAdjustment>[] = useMemo(
    () => [
      {
        key: 'createdAt',
        label: 'Tarix',
        render: (_, a) => formatDateOnly(a.createdAt),
      },
      {
        key: 'balanceType',
        label: 'Növ',
        render: (_, a) => (
          <Badge variant={a.balanceType === 'service' ? 'info' : 'primary'}>
            {a.balanceType === 'service' ? 'Xidmət' : 'Elan'}
          </Badge>
        ),
      },
      {
        key: 'adjustmentType',
        label: 'Əməliyyat',
        render: (_, a) => {
          const types: Record<string, { label: string; variant: 'success' | 'error' | 'gray' }> = {
            admin_grant: { label: 'Admin əlavə', variant: 'success' },
            admin_deduct: { label: 'Admin çıxarma', variant: 'error' },
            package_grant: { label: 'Paket', variant: 'success' },
            promotion_purchase: { label: 'Promosiya', variant: 'error' },
            refund: { label: 'Geri qaytarma', variant: 'success' },
            credit: { label: 'Kredit', variant: 'success' },
            debit: { label: 'Debit', variant: 'error' },
            expiry: { label: 'Bitmə', variant: 'gray' },
          };
          const info = types[a.adjustmentType] || { label: a.adjustmentType, variant: 'gray' as const };
          return <Badge variant={info.variant}>{info.label}</Badge>;
        },
      },
      {
        key: 'amount',
        label: 'Məbləğ',
        render: (_, a) => {
          const isPositive = ['admin_grant', 'package_grant', 'refund', 'credit'].includes(a.adjustmentType);
          return (
            <span className={isPositive ? 'text-green-600' : 'text-red-600'}>
              {isPositive ? '+' : '-'}{a.amount}
            </span>
          );
        },
      },
      {
        key: 'balances',
        label: 'Balans',
        render: (_, a) => (
          <span className="text-sm text-gray-500">
            {a.balanceBefore} → {a.balanceAfter}
          </span>
        ),
      },
      {
        key: 'reason',
        label: 'Səbəb',
        render: (_, a) => (
          <span className="text-sm text-gray-600 max-w-xs truncate block">
            {a.reason || '-'}
          </span>
        ),
      },
      {
        key: 'admin',
        label: 'Admin',
        render: (_, a) => a.admin?.name || '-',
      },
    ],
    []
  );

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <Skeleton variant="text" width="40%" height={24} className="mb-4" />
        <Card padding="md">
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="text" width="100%" height={20} />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title="Balanslar"
        description="İstifadəçi xidmət və elan balanslarını idarə edin"
        action={{
          label: 'Yeni düzəliş',
          onClick: () => handleOpenAdjustModal('service'),
          variant: 'primary',
        }}
      />

      <div className="flex gap-2 mb-4">
        <Button
          variant="ghost"
          icon={<RefreshIcon className="w-4 h-4" />}
          onClick={loadData}
        >
          Yenilə
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'service', label: 'Xidmət balansı' },
          { id: 'listing', label: 'Elan limiti' },
          { id: 'history', label: 'Tarixçə' },
        ]}
      />

      {activeTab === 'service' && (
        <Card padding="none">
          <CardContent>
            <DataTable
              columns={serviceColumns}
              data={serviceBalancesList}
              loading={loading}
              error={error}
              onRetry={loadData}
              emptyTitle={t('admin.noServiceBalances')}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'listing' && (
        <Card padding="none">
          <CardContent>
            <DataTable
              columns={listingColumns}
              data={listingBalancesList}
              loading={loading}
              error={error}
              onRetry={loadData}
              emptyTitle={t('admin.noListingQuotas')}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'history' && (
        <Card padding="none">
          <CardContent>
            <DataTable
              columns={adjustmentColumns}
              data={adjustments}
              loading={loading}
              error={error}
              onRetry={loadData}
              emptyTitle={t('admin.noAdjustments')}
            />
          </CardContent>
        </Card>
      )}

      {/* Adjust Modal */}
      <Modal
        isOpen={showAdjustModal}
        onClose={() => setShowAdjustModal(false)}
        title={adjustType === 'service' ? 'Xidmət balansını düzəlt' : 'Elan limitini düzəlt'}
        size="md"
      >
        <div className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}

          {adjustType === 'service' ? (
            <>
              <Input
                label="İstifadəçi ID"
                value={adjustForm.userId}
                onChange={(e) => setAdjustForm({ ...adjustForm, userId: e.target.value })}
                placeholder="UUID"
              />
              <Select
                label="Entity növü"
                value={adjustForm.entityType}
                onChange={(e) => setAdjustForm({ ...adjustForm, entityType: e.target.value })}
                options={[
                  { value: 'agency', label: 'Agentlik' },
                  { value: 'residential_complex', label: 'Yaşayış kompleksi' },
                ]}
              />
              <Input
                label="Entity ID"
                value={adjustForm.entityId}
                onChange={(e) => setAdjustForm({ ...adjustForm, entityId: e.target.value })}
                placeholder="UUID"
              />
            </>
          ) : (
            <Input
              label="Agentlik ID"
              value={adjustForm.agencyId}
              onChange={(e) => setAdjustForm({ ...adjustForm, agencyId: e.target.value })}
              placeholder="UUID"
            />
          )}

          <Input
            label={adjustType === 'service' ? 'Məbləğ (AZN)' : 'Limit dəyişikliyi'}
            type="number"
            value={adjustForm.amount}
            onChange={(e) => setAdjustForm({ ...adjustForm, amount: parseFloat(e.target.value) || 0 })}
            placeholder={t('admin.adjustmentPlaceholder')}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Səbəb *
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
              placeholder={t('admin.adjustmentReasonPlaceholder')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => setShowAdjustModal(false)}
              disabled={adjusting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              icon={<SaveIcon className="w-4 h-4" />}
              onClick={handleAdjust}
              isLoading={adjusting}
              disabled={!adjustForm.reason || adjustForm.reason.length < 3}
            >
              Düzəlt
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
