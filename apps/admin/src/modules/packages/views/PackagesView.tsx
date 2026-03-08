import { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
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
  ConfirmModal,
  type Column,
  EditIcon,
  DeleteIcon,
  RefreshIcon,
  SaveIcon,
} from '../../../shared/components';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { formatDateOnly } from '../../../shared/utils/date';
import * as api from '../../../lib/api';

type Package = api.Package;
type UserPackage = api.UserPackage;

const PACKAGE_TYPES = [
  { value: 'residential_complex', label: 'Yaşayış kompleksi' },
  { value: 'agency', label: 'Agentlik' },
  { value: 'individual_agent', label: 'Fərdi paket' },
];

const PACKAGE_TYPE_TABS = [
  { id: 'residential_complex', label: 'Yaşayış kompleksi' },
  { id: 'agency', label: 'Agentlik' },
  { id: 'individual_agent', label: 'Fərdi paket' },
];

const PACKAGE_TIERS = [
  { value: 'trial', label: 'TRIAL (Sınaq)' },
  { value: 'basic', label: 'BASIC' },
  { value: 'silver', label: 'SILVER' },
  { value: 'gold', label: 'GOLD' },
  { value: 'platinum', label: 'PLATINUM' },
];

const DURATION_OPTIONS = [
  { value: 10, label: '10 gün' },
  { value: 30, label: '30 gün' },
  { value: 60, label: '60 gün' },
  { value: 90, label: '90 gün' },
];

const DISCOUNT_OPTIONS = [
  { value: 0, label: '0%' },
  { value: 10, label: '10%' },
  { value: 15, label: '15%' },
  { value: 20, label: '20%' },
];

export function PackagesView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('packages');
  const [packages, setPackages] = useState<Package[]>([]);
  const [userPackages, setUserPackages] = useState<UserPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [packageTypeTab, setPackageTypeTab] = useState<'residential_complex' | 'agency' | 'individual_agent'>('residential_complex');
  const [subscriptionTypeTab, setSubscriptionTypeTab] = useState<'residential_complex' | 'agency' | 'individual_agent'>('residential_complex');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);
  const [saving, setSaving] = useState(false);
  const deactivateModal = useConfirmModal();
  const initializeModal = useConfirmModal();
  const [packageToDeactivate, setPackageToDeactivate] = useState<Package | null>(null);
  const [initializing, setInitializing] = useState(false);

  // Form state
  const [formData, setFormData] = useState<api.CreatePackageDto>({
    type: 'agency',
    tier: 'basic',
    name: '',
    nameAz: '',
    price: 0,
    durationDays: 30,
    serviceBalance: 0,
    listingBalance: undefined,
    discountPercent: 0,
    features: [],
    description: '',
    descriptionAz: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);
      const [packagesData, userPackagesData] = await Promise.all([
        api.getPackages(),
        api.getUserPackages(),
      ]);
      setPackages(packagesData);
      setUserPackages(userPackagesData);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  }

  const filteredPackages = useMemo(() => {
    return packages.filter((p) => p.type === packageTypeTab);
  }, [packages, packageTypeTab]);

  const filteredUserPackages = useMemo(() => {
    return userPackages.filter((up) => up.entityType === subscriptionTypeTab);
  }, [userPackages, subscriptionTypeTab]);

  const handleCreate = () => {
    const isIndividualAgent = packageTypeTab === 'individual_agent';
    setFormData({
      type: packageTypeTab,
      tier: 'basic',
      name: '',
      nameAz: '',
      price: 0,
      durationDays: 30,
      serviceBalance: isIndividualAgent ? 0 : 0,
      listingBalance: undefined,
      discountPercent: 0,
      features: [],
      description: '',
      descriptionAz: '',
    });
    setEditingPackage(null);
    setShowCreateModal(true);
  };

  const handleEdit = (pkg: Package) => {
    setFormData({
      type: pkg.type,
      tier: pkg.tier,
      name: pkg.name,
      nameAz: pkg.nameAz,
      price: Number(pkg.price),
      durationDays: pkg.durationDays,
      serviceBalance: Number(pkg.serviceBalance),
      listingBalance: pkg.listingBalance,
      discountPercent: pkg.discountPercent,
      features: pkg.features || [],
      description: pkg.description || '',
      descriptionAz: pkg.descriptionAz || '',
    });
    setEditingPackage(pkg);
    setShowCreateModal(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      if (editingPackage) {
        await api.updatePackage(editingPackage.id, formData);
        showToast('Paket yeniləndi', 'success');
      } else {
        await api.createPackage(formData);
        showToast('Paket yaradıldı', 'success');
      }

      setShowCreateModal(false);
      loadData();
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setSaving(false);
    }
  };

  const requestDeactivate = (pkg: Package) => {
    setPackageToDeactivate(pkg);
    deactivateModal.open();
  };

  const confirmDeactivate = async () => {
    if (!packageToDeactivate) return;
    try {
      await api.deactivatePackage(packageToDeactivate.id);
      showToast('Paket deaktiv edildi', 'success');
      deactivateModal.close();
      setPackageToDeactivate(null);
      loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  };

  const handleActivateUserPackage = async (userPkg: UserPackage) => {
    try {
      await api.activateUserPackage(userPkg.id);
      showToast('İstifadəçi paketi aktivləşdirildi', 'success');
      loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  };

  const requestInitialize = () => {
    initializeModal.open();
  };

  const confirmInitialize = async () => {
    try {
      setInitializing(true);
      await api.initializePackages();
      showToast('Paketlər yeniləndi', 'success');
      initializeModal.close();
      loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setInitializing(false);
    }
  };

  const packageColumns: Column<Package>[] = useMemo(
    () => [
      {
        key: 'type',
        label: 'Növ',
        render: (_, pkg) => {
          const labels: Record<string, string> = {
            agency: 'Agentlik',
            residential_complex: 'Yaşayış kompleksi',
            individual_agent: 'Fərdi paket',
          };
          return <span className="text-sm text-gray-700">{labels[pkg.type] || pkg.type}</span>;
        },
      },
      {
        key: 'tier',
        label: 'Səviyyə',
        render: (_, pkg) => {
          const colors: Record<string, 'gray' | 'info' | 'warning' | 'success'> = {
            trial: 'info',
            basic: 'gray',
            silver: 'info',
            gold: 'warning',
            platinum: 'success',
          };
          return <Badge variant={colors[pkg.tier] || 'gray'}>{pkg.tier.toUpperCase()}</Badge>;
        },
      },
      {
        key: 'name',
        label: 'Ad',
        render: (_, pkg) => (
          <div className="text-gray-900">
            <div className="font-medium">{pkg.nameAz}</div>
            <div className="text-sm text-gray-500">{pkg.name}</div>
          </div>
        ),
      },
      {
        key: 'price',
        label: 'Qiymət',
        render: (_, pkg) => (
          <div className="font-semibold text-green-600">
            {(Number(pkg.price) || 0).toFixed(2)} AZN
          </div>
        ),
      },
      {
        key: 'durationDays',
        label: 'Müddət',
        render: (_, pkg) => `${pkg.durationDays} gün`,
      },
      {
        key: 'serviceBalance',
        label: 'Xidmət balansı',
        render: (_, pkg) => `${(Number(pkg.serviceBalance) || 0).toFixed(2)} AZN`,
      },
      {
        key: 'listingBalance',
        label: 'Elan limiti',
        render: (_, pkg) =>
          pkg.listingBalance !== null && pkg.listingBalance !== undefined
            ? pkg.listingBalance
            : '-',
      },
      {
        key: 'discountPercent',
        label: 'Endirim',
        render: (_, pkg) =>
          pkg.discountPercent > 0 ? (
            <Badge variant="success">{pkg.discountPercent}%</Badge>
          ) : (
            '-'
          ),
      },
      {
        key: 'isActive',
        label: 'Status',
        render: (_, pkg) => (
          <Badge variant={pkg.isActive ? 'success' : 'gray'}>
            {pkg.isActive ? 'Aktiv' : 'Deaktiv'}
          </Badge>
        ),
      },
      {
        key: 'actions',
        label: t('common.actions'),
        render: (_, pkg) => (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => handleEdit(pkg)}
            >
              {t('common.edit')}
            </Button>
            {pkg.isActive && (
              <Button
                variant="danger"
                size="sm"
                icon={<DeleteIcon className="w-4 h-4" />}
                onClick={() => requestDeactivate(pkg)}
              >
                Deaktiv
              </Button>
            )}
          </div>
        ),
      },
    ],
    [t]
  );

  const userPackageColumns: Column<UserPackage>[] = useMemo(
    () => [
      {
        key: 'user',
        label: 'İstifadəçi',
        render: (_, up) => {
          const u = up.user as { profileData?: { firstName?: string; lastName?: string }; mobileNumber?: string } | undefined;
          if (!u) return up.userId;
          const name = [u.profileData?.firstName, u.profileData?.lastName].filter(Boolean).join(' ');
          return name || u.mobileNumber || up.userId;
        },
      },
      {
        key: 'entityType',
        label: 'Növ',
        render: (_, up) => {
          const labels: Record<string, string> = {
            agency: 'Agentlik',
            residential_complex: 'Yaşayış kompleksi',
            individual_agent: 'Fərdi paket',
          };
          return <span className="text-sm text-gray-700">{labels[up.entityType] || up.entityType}</span>;
        },
      },
      {
        key: 'package',
        label: 'Paket',
        render: (_, up) =>
          up.package ? (
            <span className="text-sm text-gray-700">
              {up.package.nameAz || up.package.name || up.package.tier?.toUpperCase() || '-'}
            </span>
          ) : (
            '-'
          ),
      },
      {
        key: 'startDate',
        label: 'Başlama',
        render: (_, up) => formatDateOnly(up.startDate),
      },
      {
        key: 'endDate',
        label: 'Bitmə',
        render: (_, up) => formatDateOnly(up.endDate),
      },
      {
        key: 'status',
        label: 'Status',
        render: (_, up) => {
          const colors: Record<string, 'warning' | 'success' | 'gray' | 'error'> = {
            pending: 'warning',
            active: 'success',
            expired: 'gray',
            cancelled: 'error',
          };
          const labels: Record<string, string> = {
            pending: 'Gözləyir',
            active: 'Aktiv',
            expired: 'Bitib',
            cancelled: 'Ləğv edilib',
          };
          return <Badge variant={colors[up.status]}>{labels[up.status]}</Badge>;
        },
      },
      {
        key: 'autoRenew',
        label: 'Avto-yenilənmə',
        render: (_, up) => (up.autoRenew ? 'Bəli' : 'Xeyr'),
      },
      {
        key: 'actions',
        label: t('common.actions'),
        render: (_, up) =>
          up.status === 'pending' ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleActivateUserPackage(up)}
            >
              Aktivləşdir
            </Button>
          ) : null,
      },
    ],
    [t]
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
        title="Paketlər"
        description="Yaşayış kompleksi, Agentlik və Fərdi paketləri idarə edin"
        action={{
          label: 'Yeni paket',
          onClick: handleCreate,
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
        <Button variant="secondary" onClick={requestInitialize}>
          Standartları yüklə
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'packages', label: 'Paketlər' },
          { id: 'subscriptions', label: 'Abunəliklər' },
        ]}
      />

      {activeTab === 'packages' && (
        <Card padding="none">
          <div className="p-4 border-b space-y-4">
            <Tabs
              activeTab={packageTypeTab}
              onChange={(id) => setPackageTypeTab(id as typeof packageTypeTab)}
              tabs={PACKAGE_TYPE_TABS}
            />
            <div className="text-sm text-gray-500">
              Cəmi: {filteredPackages.length} paket
            </div>
          </div>
          <CardContent>
            <DataTable
              columns={packageColumns}
              data={filteredPackages}
              loading={loading}
              error={error}
              onRetry={loadData}
              emptyTitle={t('admin.noPackagesFound')}
              filterable
              searchable
              enableSavedViews
              viewStorageKey={`admin-packages-${packageTypeTab}`}
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'subscriptions' && (
        <Card padding="none">
          <div className="p-4 border-b space-y-4">
            <Tabs
              activeTab={subscriptionTypeTab}
              onChange={(id) => setSubscriptionTypeTab(id as typeof subscriptionTypeTab)}
              tabs={PACKAGE_TYPE_TABS}
            />
            <div className="text-sm text-gray-500">
              Cəmi: {filteredUserPackages.length} abunəlik
            </div>
          </div>
          <CardContent>
            <DataTable
              columns={userPackageColumns}
              data={filteredUserPackages}
              loading={loading}
              error={error}
              onRetry={loadData}
              emptyTitle={t('admin.noSubscriptionsFound')}
              filterable
              searchable
              enableSavedViews
              viewStorageKey={`admin-subscriptions-${subscriptionTypeTab}`}
            />
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title={editingPackage ? 'Paketi redaktə et' : 'Yeni paket yarat'}
        size="lg"
      >
        <div className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Növ"
              value={formData.type}
              onChange={(e) => {
                const newType = e.target.value as api.CreatePackageDto['type'];
                setFormData({
                  ...formData,
                  type: newType,
                  serviceBalance: newType === 'individual_agent' ? 0 : formData.serviceBalance,
                });
              }}
              options={PACKAGE_TYPES}
              disabled={!!editingPackage}
            />
            <Select
              label="Səviyyə"
              value={formData.tier}
              onChange={(e) =>
                setFormData({ ...formData, tier: e.target.value as any })
              }
              options={
                formData.type === 'individual_agent'
                  ? PACKAGE_TIERS
                  : PACKAGE_TIERS.filter((t) => t.value !== 'trial')
              }
              disabled={!!editingPackage}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ad (EN)"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={t('admin.basicPackagePlaceholder')}
            />
            <Input
              label="Ad (AZ)"
              value={formData.nameAz}
              onChange={(e) => setFormData({ ...formData, nameAz: e.target.value })}
              placeholder={t('admin.basicPackagePlaceholderAz')}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Qiymət (AZN)"
              type="number"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
              }
            />
            <Select
              label="Müddət"
              value={formData.durationDays}
              onChange={(e) =>
                setFormData({ ...formData, durationDays: parseInt(e.target.value) })
              }
              options={DURATION_OPTIONS.map((d) => ({
                value: d.value.toString(),
                label: d.label,
              }))}
            />
            <Select
              label="Endirim"
              value={formData.discountPercent?.toString() || '0'}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  discountPercent: parseInt(e.target.value),
                })
              }
              options={DISCOUNT_OPTIONS.map((d) => ({
                value: d.value.toString(),
                label: d.label,
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {formData.type !== 'individual_agent' && (
              <Input
                label="Xidmət balansı (AZN)"
                type="number"
                value={formData.serviceBalance}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    serviceBalance: parseFloat(e.target.value) || 0,
                  })
                }
              />
            )}
            {(formData.type === 'agency' || formData.type === 'individual_agent') && (
              <Input
                label="Elan limiti"
                type="number"
                value={formData.listingBalance || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    listingBalance: parseInt(e.target.value) || undefined,
                  })
                }
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Təsvir (EN)
              </label>
              <textarea
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
                value={formData.description || ''}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Təsvir (AZ)
              </label>
              <textarea
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={3}
                value={formData.descriptionAz || ''}
                onChange={(e) =>
                  setFormData({ ...formData, descriptionAz: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => setShowCreateModal(false)}
              disabled={saving}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              icon={<SaveIcon className="w-4 h-4" />}
              onClick={handleSave}
              isLoading={saving}
            >
              {editingPackage ? t('common.save') : t('common.create')}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={deactivateModal.isOpen}
        onClose={() => {
          deactivateModal.close();
          setPackageToDeactivate(null);
        }}
        onConfirm={confirmDeactivate}
        type="delete"
        title={t('admin.deactivatePackage')}
        message={t('admin.confirmDeactivatePackage', { name: packageToDeactivate?.name || '' })}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      <ConfirmModal
        isOpen={initializeModal.isOpen}
        onClose={initializeModal.close}
        onConfirm={confirmInitialize}
        type="delete"
        title={t('admin.reinitializePackages')}
        message={t('admin.confirmReinitializePackages')}
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
        isLoading={initializing}
      />
    </div>
  );
}
