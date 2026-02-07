import { useState, useEffect, useMemo } from 'react';
import {
  getAllTrials,
  getTrialStats,
  extendTrial,
  addTrialQuota,
  TrialEntity,
  TrialStats,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import {
  Button,
  Card,
  Badge,
  DataTable,
  Modal,
  Select,
  EmptyState,
  Skeleton,
  RefreshIcon,
  type Column,
} from '../../../shared/components';
import { StatCard } from '../../promotions/components/StatCard';

export function TrialsView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [trials, setTrials] = useState<TrialEntity[]>([]);
  const [stats, setStats] = useState<TrialStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '' as '' | 'agency' | 'residential_complex',
    status: '' as '' | 'not_started' | 'active' | 'expired' | 'converted',
  });

  // Extend trial modal
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [extendingTrial, setExtendingTrial] = useState<TrialEntity | null>(null);
  const [extendForm, setExtendForm] = useState({ additionalDays: 7, reason: '' });
  const [extending, setExtending] = useState(false);

  // Add quota modal
  const [showQuotaModal, setShowQuotaModal] = useState(false);
  const [quotaTrial, setQuotaTrial] = useState<TrialEntity | null>(null);
  const [quotaForm, setQuotaForm] = useState({ additionalQuota: 5, reason: '' });
  const [addingQuota, setAddingQuota] = useState(false);

  useEffect(() => {
    fetchData();
  }, [filters]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [trialsData, statsData] = await Promise.all([
        getAllTrials({
          type: filters.type || undefined,
          status: filters.status || undefined,
          limit: 100,
        }),
        getTrialStats(),
      ]);
      setTrials(trialsData.data);
      setStats(statsData);
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Sınaq məlumatlarını yükləmək alınmadı'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExtendTrial = async () => {
    if (!extendingTrial || !extendForm.reason.trim()) return;

    try {
      setExtending(true);
      await extendTrial(
        extendingTrial.id,
        extendingTrial.type,
        extendForm.additionalDays,
        extendForm.reason,
      );
      showToast('Sınaq müddəti uzadıldı', 'success');
      setShowExtendModal(false);
      setExtendingTrial(null);
      setExtendForm({ additionalDays: 7, reason: '' });
      fetchData();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Sınaq müddətini uzatmaq alınmadı'), 'error');
    } finally {
      setExtending(false);
    }
  };

  const handleAddQuota = async () => {
    if (!quotaTrial || !quotaForm.reason.trim()) return;

    try {
      setAddingQuota(true);
      await addTrialQuota(
        quotaTrial.id,
        quotaTrial.type,
        quotaForm.additionalQuota,
        quotaForm.reason,
      );
      showToast('Sınaq kvotası artırıldı', 'success');
      setShowQuotaModal(false);
      setQuotaTrial(null);
      setQuotaForm({ additionalQuota: 5, reason: '' });
      fetchData();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Sınaq kvotasını artırmaq alınmadı'), 'error');
    } finally {
      setAddingQuota(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'error' | 'gray' | 'primary'> = {
      active: 'success',
      expired: 'error',
      converted: 'primary',
      not_started: 'gray',
    };
    const labels: Record<string, string> = {
      active: 'Aktiv',
      expired: 'Bitmiş',
      converted: 'Paketə keçdi',
      not_started: 'Başlamayıb',
    };
    return <Badge variant={variants[status] || 'gray'}>{labels[status] || status}</Badge>;
  };

  const getTypeBadge = (type: string) => {
    return (
      <Badge variant={type === 'agency' ? 'info' : 'warning'}>
        {type === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi'}
      </Badge>
    );
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const columns: Column<TrialEntity>[] = useMemo(
    () => [
      {
        key: 'name',
        label: 'Ad',
        render: (_, trial) => (
          <div>
            <div className="font-medium text-gray-900">{trial.name}</div>
            <div className="text-xs text-gray-500">{trial.id.slice(0, 8)}...</div>
          </div>
        ),
      },
      {
        key: 'type',
        label: 'Növ',
        render: (_, trial) => getTypeBadge(trial.type),
      },
      {
        key: 'status',
        label: 'Status',
        render: (_, trial) => getStatusBadge(trial.trialStatus),
      },
      {
        key: 'dates',
        label: 'Tarixlər',
        render: (_, trial) => (
          <div className="text-sm">
            <div>Başlama: {formatDate(trial.trialStartAt)}</div>
            <div>Bitmə: {formatDate(trial.trialEndAt)}</div>
          </div>
        ),
      },
      {
        key: 'daysRemaining',
        label: 'Qalan gün',
        render: (_, trial) => {
          if (trial.trialStatus !== 'active' || trial.daysRemaining === null) {
            return <span className="text-gray-400">-</span>;
          }
          const isUrgent = trial.daysRemaining <= 3;
          return (
            <Badge variant={isUrgent ? 'warning' : 'success'}>
              {trial.daysRemaining} gün
            </Badge>
          );
        },
      },
      {
        key: 'quota',
        label: 'Kvota',
        render: (_, trial) => (
          <div className="text-sm">
            <span className="font-medium">{trial.usedListings}</span>
            <span className="text-gray-400"> / </span>
            <span>{trial.trialListingQuota || 0}</span>
          </div>
        ),
      },
      {
        key: 'hasPackage',
        label: 'Paket',
        render: (_, trial) => (
          <Badge variant={trial.hasActivePackage ? 'success' : 'gray'}>
            {trial.hasActivePackage ? 'Var' : 'Yoxdur'}
          </Badge>
        ),
      },
      {
        key: 'actions',
        label: 'Əməliyyatlar',
        render: (_, trial) => (
          <div className="flex gap-2">
            {trial.trialStatus === 'active' && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setExtendingTrial(trial);
                    setShowExtendModal(true);
                  }}
                >
                  Uzat
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuotaTrial(trial);
                    setShowQuotaModal(true);
                  }}
                >
                  +Kvota
                </Button>
              </>
            )}
            {trial.trialStatus === 'expired' && !trial.hasActivePackage && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExtendingTrial(trial);
                  setShowExtendModal(true);
                }}
              >
                Yenidən Başlat
              </Button>
            )}
          </div>
        ),
      },
    ],
    [],
  );

  if (loading && !trials.length) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rectangular" height={100} />
          ))}
        </div>
        <Skeleton variant="rectangular" height={400} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          <StatCard title="Ümumi Sınaq" value={stats.totalTrials.toString()} icon="📊" color="blue" />
          <StatCard title="Aktiv" value={stats.activeTrials.toString()} icon="✅" color="green" />
          <StatCard title="Bitmiş" value={stats.expiredTrials.toString()} icon="⏰" color="gray" />
          <StatCard title="Paketə Keçdi" value={stats.convertedTrials.toString()} icon="💳" color="purple" />
          <StatCard title="Başlamayıb" value={stats.notStartedTrials.toString()} icon="⏸️" color="orange" />
          <StatCard title="Konversiya" value={`${stats.conversionRate}%`} icon="📈" color="cyan" />
          <StatCard title="Ort. Müddət" value={`${stats.avgTrialDuration} gün`} icon="📅" color="indigo" />
          <StatCard
            title="3 gündə bitəcək"
            value={stats.expiringIn3Days.toString()}
            icon="⚠️"
            color={stats.expiringIn3Days > 0 ? 'red' : 'green'}
          />
        </div>
      )}

      {/* Filters */}
      <Card padding="md">
        <div className="flex flex-wrap items-center gap-4">
          <Select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as typeof filters.type })}
            options={[
              { value: '', label: 'Bütün növlər' },
              { value: 'agency', label: 'Agentliklər' },
              { value: 'residential_complex', label: 'Yaşayış Kompleksləri' },
            ]}
            className="w-48"
          />
          <Select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as typeof filters.status })}
            options={[
              { value: '', label: 'Bütün statuslar' },
              { value: 'active', label: 'Aktiv' },
              { value: 'expired', label: 'Bitmiş' },
              { value: 'converted', label: 'Paketə keçdi' },
              { value: 'not_started', label: 'Başlamayıb' },
            ]}
            className="w-48"
          />
          <div className="ml-auto">
            <Button
              variant="ghost"
              icon={<RefreshIcon className="w-4 h-4" />}
              onClick={fetchData}
            >
              Yenilə
            </Button>
          </div>
        </div>
      </Card>

      {/* Trials Table */}
      {trials.length === 0 ? (
        <EmptyState
          title="Sınaq tapılmadı"
          description="Seçilmiş filtrlərə uyğun sınaq yoxdur"
        />
      ) : (
        <DataTable
          columns={columns}
          data={trials}
          loading={loading}
          searchable={true}
          searchPlaceholder="Ad ilə axtar..."
          emptyTitle="Sınaq tapılmadı"
          emptyDescription="Seçilmiş filtrlərə uyğun sınaq yoxdur"
        />
      )}

      {/* Info Card */}
      <Card padding="md" className="bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <div className="text-2xl">💡</div>
          <div>
            <h4 className="font-semibold text-blue-800">Sınaq Sistemi Haqqında</h4>
            <ul className="mt-2 text-sm text-blue-700 space-y-1 list-disc list-inside">
              <li>Sınaq müddəti agentliklər və yaşayış kompleksləri üçün avtomatik başlayır</li>
              <li>Standart sınaq müddəti: 10 gün, Agentlik kvotası: 15 elan, Kompleks kvotası: 20 elan</li>
              <li>Sınaq bitdikdən sonra istifadəçi paket almalıdır</li>
              <li>Konversiya dərəcəsi = Paketə keçənlər / (Paketə keçənlər + Bitənlər)</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Extend Trial Modal */}
      <Modal
        isOpen={showExtendModal}
        onClose={() => {
          setShowExtendModal(false);
          setExtendingTrial(null);
        }}
        title="Sınaq Müddətini Uzat"
        size="md"
      >
        <div className="space-y-4">
          {extendingTrial && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-gray-500">Ad:</span>
                <span className="font-medium">{extendingTrial.name}</span>
                <span className="text-gray-500">Növ:</span>
                {getTypeBadge(extendingTrial.type)}
                <span className="text-gray-500">Cari bitmə:</span>
                <span>{formatDate(extendingTrial.trialEndAt)}</span>
              </div>
            </div>
          )}

          <Select
            label="Əlavə gün sayı"
            value={extendForm.additionalDays.toString()}
            onChange={(e) => setExtendForm({ ...extendForm, additionalDays: parseInt(e.target.value) })}
            options={[
              { value: '3', label: '3 gün' },
              { value: '5', label: '5 gün' },
              { value: '7', label: '7 gün' },
              { value: '10', label: '10 gün' },
              { value: '14', label: '14 gün' },
              { value: '30', label: '30 gün' },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Səbəb *
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={extendForm.reason}
              onChange={(e) => setExtendForm({ ...extendForm, reason: e.target.value })}
              placeholder="Uzatma səbəbini yazın (minimum 3 simvol)"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => {
                setShowExtendModal(false);
                setExtendingTrial(null);
              }}
              disabled={extending}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleExtendTrial}
              isLoading={extending}
              disabled={!extendForm.reason || extendForm.reason.length < 3}
            >
              Uzat
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Quota Modal */}
      <Modal
        isOpen={showQuotaModal}
        onClose={() => {
          setShowQuotaModal(false);
          setQuotaTrial(null);
        }}
        title="Sınaq Kvotası Artır"
        size="md"
      >
        <div className="space-y-4">
          {quotaTrial && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-gray-500">Ad:</span>
                <span className="font-medium">{quotaTrial.name}</span>
                <span className="text-gray-500">Cari kvota:</span>
                <span>{quotaTrial.usedListings} / {quotaTrial.trialListingQuota || 0}</span>
              </div>
            </div>
          )}

          <Select
            label="Əlavə kvota"
            value={quotaForm.additionalQuota.toString()}
            onChange={(e) => setQuotaForm({ ...quotaForm, additionalQuota: parseInt(e.target.value) })}
            options={[
              { value: '5', label: '5 elan' },
              { value: '10', label: '10 elan' },
              { value: '15', label: '15 elan' },
              { value: '20', label: '20 elan' },
              { value: '25', label: '25 elan' },
              { value: '50', label: '50 elan' },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Səbəb *
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={quotaForm.reason}
              onChange={(e) => setQuotaForm({ ...quotaForm, reason: e.target.value })}
              placeholder="Kvota artırma səbəbini yazın (minimum 3 simvol)"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => {
                setShowQuotaModal(false);
                setQuotaTrial(null);
              }}
              disabled={addingQuota}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleAddQuota}
              isLoading={addingQuota}
              disabled={!quotaForm.reason || quotaForm.reason.length < 3}
            >
              Artır
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
