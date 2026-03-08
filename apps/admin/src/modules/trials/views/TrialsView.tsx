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
import { formatDateOnly } from '../../../shared/utils/date';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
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
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<TrialStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    type: '' as '' | 'agency' | 'residential_complex',
    status: '' as '' | 'not_started' | 'active' | 'expired' | 'converted',
  });

  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });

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
  }, [filters, page, pageSize]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [trialsData, statsData] = await Promise.all([
        getAllTrials({
          type: filters.type || undefined,
          status: filters.status || undefined,
          page,
          limit: pageSize,
        }),
        getTrialStats(),
      ]);
      setTrials(trialsData.data);
      setTotal(trialsData.total);
      setStats(statsData);
    } catch (err) {
      const msg = getApiErrorMessage(err, t('trials.loadError'));
      setError(msg);
      showToast(msg, 'error');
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
      showToast(t('trials.extendedSuccess'), 'success');
      setShowExtendModal(false);
      setExtendingTrial(null);
      setExtendForm({ additionalDays: 7, reason: '' });
      fetchData();
    } catch (error) {
      showToast(getApiErrorMessage(error, t('trials.extendError')), 'error');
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
      showToast(t('trials.quotaAddedSuccess'), 'success');
      setShowQuotaModal(false);
      setQuotaTrial(null);
      setQuotaForm({ additionalQuota: 5, reason: '' });
      fetchData();
    } catch (error) {
      showToast(getApiErrorMessage(error, t('trials.quotaError')), 'error');
    } finally {
      setAddingQuota(false);
    }
  };

  const statusLabels: Record<string, string> = {
    active: t('trials.statusActive'),
    expired: t('trials.statusExpired'),
    converted: t('trials.statusConverted'),
    not_started: t('trials.statusNotStarted'),
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'error' | 'gray' | 'primary'> = {
      active: 'success',
      expired: 'error',
      converted: 'primary',
      not_started: 'gray',
    };
    return <Badge variant={variants[status] || 'gray'}>{statusLabels[status] || status}</Badge>;
  };

  const getTypeBadge = (type: string) => {
    return (
      <Badge variant={type === 'agency' ? 'info' : 'warning'}>
        {type === 'agency' ? t('trials.typeAgency') : t('trials.typeResidentialComplex')}
      </Badge>
    );
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return formatDateOnly(date);
  };

  const columns: Column<TrialEntity>[] = useMemo(
    () => [
      {
        key: 'name',
        label: t('trials.columnName'),
        render: (_, trial) => (
          <div>
            <div className="font-medium text-gray-900">{trial.name}</div>
            <div className="text-xs text-gray-500">{trial.id.slice(0, 8)}...</div>
          </div>
        ),
      },
      {
        key: 'type',
        label: t('trials.columnType'),
        render: (_, trial) => getTypeBadge(trial.type),
      },
      {
        key: 'status',
        label: t('trials.columnStatus'),
        render: (_, trial) => getStatusBadge(trial.trialStatus),
      },
      {
        key: 'dates',
        label: t('trials.columnDates'),
        render: (_, trial) => (
          <div className="text-sm">
            <div>{t('trials.startDate')}: {formatDate(trial.trialStartAt)}</div>
            <div>{t('trials.endDate')}: {formatDate(trial.trialEndAt)}</div>
          </div>
        ),
      },
      {
        key: 'daysRemaining',
        label: t('trials.columnDaysRemaining'),
        render: (_, trial) => {
          if (trial.trialStatus !== 'active' || trial.daysRemaining === null) {
            return <span className="text-gray-400">-</span>;
          }
          const isUrgent = trial.daysRemaining <= 3;
          return (
            <Badge variant={isUrgent ? 'warning' : 'success'}>
              {trial.daysRemaining} {t('trials.days')}
            </Badge>
          );
        },
      },
      {
        key: 'quota',
        label: t('trials.columnQuota'),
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
        label: t('trials.columnPackage'),
        render: (_, trial) => (
          <Badge variant={trial.hasActivePackage ? 'success' : 'gray'}>
            {trial.hasActivePackage ? t('trials.packageYes') : t('trials.packageNo')}
          </Badge>
        ),
      },
      {
        key: 'actions',
        label: t('trials.columnActions'),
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
                  {t('trials.extendAction')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuotaTrial(trial);
                    setShowQuotaModal(true);
                  }}
                >
                  {t('trials.addQuotaAction')}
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
                {t('trials.restartAction')}
              </Button>
            )}
          </div>
        ),
      },
    ],
    [t],
  );

  if (loading && !trials.length) {
    return (
      <div className="space-y-6">

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title={t('trials.statTotal')} value={stats.totalTrials.toString()} icon="Σ" color="blue" />
          <StatCard title={t('trials.statusActive')} value={stats.activeTrials.toString()} icon="✓" color="green" />
          <StatCard title={t('trials.statusExpired')} value={stats.expiredTrials.toString()} icon="✕" color="gray" />
          <StatCard title={t('trials.statusConverted')} value={stats.convertedTrials.toString()} icon="↗" color="purple" />
          <StatCard title={t('trials.statusNotStarted')} value={stats.notStartedTrials.toString()} icon="◌" color="orange" />
          <StatCard title={t('trials.statConversion')} value={`${stats.conversionRate}%`} icon="%" color="cyan" />
          <StatCard title={t('trials.statAvgDuration')} value={`${stats.avgTrialDuration} ${t('trials.days')}`} icon="⌀" color="indigo" />
          <StatCard
            title={t('trials.statExpiringSoon')}
            value={stats.expiringIn3Days.toString()}
            icon="!"
            color={stats.expiringIn3Days > 0 ? 'red' : 'yellow'}
          />
        </div>
      )}

      {/* Filters */}
      <Card padding="md">
        <div className="flex flex-wrap items-center gap-4">
          <Select
            value={filters.type}
            onChange={(e) => {
              setFilters({ ...filters, type: e.target.value as typeof filters.type });
              setPage(1);
            }}
            options={[
              { value: '', label: t('trials.allTypes') },
              { value: 'agency', label: t('trials.agencies') },
              { value: 'residential_complex', label: t('trials.residentialComplexes') },
            ]}
            className="w-48"
          />
          <Select
            value={filters.status}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value as typeof filters.status });
              setPage(1);
            }}
            options={[
              { value: '', label: t('trials.allStatuses') },
              { value: 'active', label: t('trials.statusActive') },
              { value: 'expired', label: t('trials.statusExpired') },
              { value: 'converted', label: t('trials.statusConverted') },
              { value: 'not_started', label: t('trials.statusNotStarted') },
            ]}
            className="w-48"
          />
          <div className="ml-auto">
            <Button
              variant="ghost"
              icon={<RefreshIcon className="w-4 h-4" />}
              onClick={fetchData}
            >
              {t('common.refresh')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Trials Table */}
      {trials.length === 0 && !loading ? (
        <EmptyState
          title={t('trials.noTrialsFound')}
          description={t('trials.noTrialsFiltered')}
        />
      ) : (
        <DataTable
          columns={columns}
          data={trials}
          loading={loading}
          error={error}
          onRetry={fetchData}
          pagination={{
            page,
            pageSize,
            total,
            onPageChange: setPage,
            onPageSizeChange: (nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            },
          }}
          emptyTitle={t('trials.noTrialsFound')}
          emptyDescription={t('trials.noTrialsFiltered')}
        />
      )}

      {/* Info Card */}
      <Card padding="md" className="bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <div className="text-lg text-blue-600 font-bold mt-0.5">i</div>
          <div>
            <h4 className="font-semibold text-blue-800">{t('trials.trialSystemAbout')}</h4>
            <ul className="mt-2 text-sm text-blue-700 space-y-1 list-disc list-inside">
              <li>{t('trials.trialSystemInfo1')}</li>
              <li>{t('trials.trialSystemInfo2')}</li>
              <li>{t('trials.trialSystemInfo3')}</li>
              <li>{t('trials.trialSystemInfo4')}</li>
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
        title={t('trials.extendTrial')}
        size="md"
      >
        <div className="space-y-4">
          {extendingTrial && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-gray-500">{t('trials.name')}:</span>
                <span className="font-medium">{extendingTrial.name}</span>
                <span className="text-gray-500">{t('trials.type')}:</span>
                {getTypeBadge(extendingTrial.type)}
                <span className="text-gray-500">{t('trials.currentEnd')}:</span>
                <span>{formatDate(extendingTrial.trialEndAt)}</span>
              </div>
            </div>
          )}

          <Select
            label={t('trials.additionalDays')}
            value={extendForm.additionalDays.toString()}
            onChange={(e) => setExtendForm({ ...extendForm, additionalDays: parseInt(e.target.value) })}
            options={[
              { value: '3', label: t('trials.days3') },
              { value: '5', label: t('trials.days5') },
              { value: '7', label: t('trials.days7') },
              { value: '10', label: t('trials.days10') },
              { value: '14', label: t('trials.days14') },
              { value: '30', label: t('trials.days30') },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('trials.reasonRequired')}
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={extendForm.reason}
              onChange={(e) => setExtendForm({ ...extendForm, reason: e.target.value })}
              placeholder={t('trials.extendReasonPlaceholder')}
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
              {t('trials.extend')}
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
        title={t('trials.addQuota')}
        size="md"
      >
        <div className="space-y-4">
          {quotaTrial && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-gray-500">{t('trials.name')}:</span>
                <span className="font-medium">{quotaTrial.name}</span>
                <span className="text-gray-500">{t('trials.currentQuota')}:</span>
                <span>{quotaTrial.usedListings} / {quotaTrial.trialListingQuota || 0}</span>
              </div>
            </div>
          )}

          <Select
            label={t('trials.additionalQuota')}
            value={quotaForm.additionalQuota.toString()}
            onChange={(e) => setQuotaForm({ ...quotaForm, additionalQuota: parseInt(e.target.value) })}
            options={[
              { value: '5', label: t('trials.listings5') },
              { value: '10', label: t('trials.listings10') },
              { value: '15', label: t('trials.listings15') },
              { value: '20', label: t('trials.listings20') },
              { value: '25', label: t('trials.listings25') },
              { value: '50', label: t('trials.listings50') },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('trials.reasonRequired')}
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={quotaForm.reason}
              onChange={(e) => setQuotaForm({ ...quotaForm, reason: e.target.value })}
              placeholder={t('trials.quotaReasonPlaceholder')}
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
              {t('trials.add')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
