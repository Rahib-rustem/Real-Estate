import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { User } from '@apartments/shared';
import {
  useGetAllUsersQuery,
  useLazyGetUserActivityLogsQuery,
  useLazyGetUserSuspensionsQuery,
  useLazyGetUserCommunicationsQuery,
  useLazyGetUserStatisticsQuery,
  useSuspendUserMutation,
  useLiftSuspensionMutation,
  useSendCommunicationMutation,
  type UserActivityLog,
  type UserSuspension,
  type UserCommunication,
  type UserStatistics,
  ActivityType,
  SuspensionType,
  SuspensionReason,
  CommunicationType,
} from '@/api/usersApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { formatDateOnly } from '@/shared/utils/date';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { usePagedQuery } from '@/shared/hooks';
import { PageHeader, Button, Badge, Card, CardTitle, DataTable, Select, Input, Modal, ConfirmModal, Tabs, AddIcon, CheckIcon, type Column } from '@/shared/components';

const PAGE_SIZE = 20;

const INITIAL_SUSPEND_FORM = {
  suspensionType: SuspensionType.TEMPORARY,
  reason: SuspensionReason.OTHER,
  reasonDetails: '',
  endsAt: '',
};

const INITIAL_SEND_FORM = {
  type: CommunicationType.EMAIL,
  subject: '',
  message: '',
};

function getUserDisplayName(user: User): string {
  return user.profileData?.firstName && user.profileData?.lastName
    ? `${user.profileData.firstName} ${user.profileData.lastName}`
    : user.mobileNumber;
}

function getActivityBadgeVariant(type: string): 'success' | 'error' | 'info' | 'gray' {
  if (type.includes('CREATED') || type.includes('APPROVED')) return 'success';
  if (type.includes('DELETED') || type.includes('REJECTED') || type.includes('SUSPENDED')) return 'error';
  if (type.includes('UPDATED')) return 'info';
  return 'gray';
}

export function UserManagementView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'activity' | 'suspensions' | 'communications'>('activity');

  // Server-side user search
  const { page: usersPage, setPage: setUsersPage, search: userSearch, setSearch: setUserSearch, debouncedSearch } = usePagedQuery({ initialPageSize: PAGE_SIZE });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Activity logs
  const [activityLogs, setActivityLogs] = useState<UserActivityLog[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);
  const [activityFilters, setActivityFilters] = useState<{ activityType?: ActivityType }>({});
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);

  // Suspensions
  const [suspensions, setSuspensions] = useState<UserSuspension[]>([]);
  const [loadingSuspensions, setLoadingSuspensions] = useState(false);
  const [suspensionsError, setSuspensionsError] = useState<string | null>(null);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showSuspendConfirm, setShowSuspendConfirm] = useState(false);
  const [suspendFormData, setSuspendFormData] = useState(INITIAL_SUSPEND_FORM);

  // Communications
  const [communications, setCommunications] = useState<UserCommunication[]>([]);
  const [communicationsTotal, setCommunicationsTotal] = useState(0);
  const [communicationsPage, setCommunicationsPage] = useState(1);
  const [loadingCommunications, setLoadingCommunications] = useState(false);
  const [communicationsError, setCommunicationsError] = useState<string | null>(null);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendFormData, setSendFormData] = useState(INITIAL_SEND_FORM);

  // User statistics + submission state
  const [userStats, setUserStats] = useState<UserStatistics | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cache loaded tabs per user
  const loadedTabsRef = useRef<Set<string>>(new Set());

  // Localized enum labels
  const activityTypeLabels = useMemo<Record<string, string>>(() => {
    const entries = Object.values(ActivityType).map(
      (type) => [type, t(`admin.activity${type}`)] as const,
    );
    return Object.fromEntries(entries);
  }, [t]);

  const suspensionReasonLabels = useMemo<Record<string, string>>(() => {
    const entries = Object.values(SuspensionReason).map(
      (reason) => [reason, t(`admin.suspensionReason${reason}`)] as const,
    );
    return Object.fromEntries(entries);
  }, [t]);

  const getActivityLabel = (type: string) => activityTypeLabels[type] || type.replace(/_/g, ' ');
  const getSuspensionReasonLabel = (reason: string) => suspensionReasonLabels[reason] || reason.replace(/_/g, ' ');

  // Form validation
  const isSuspendFormValid = useMemo(() => {
    if (!suspendFormData.reasonDetails.trim()) return false;
    if (suspendFormData.suspensionType === SuspensionType.TEMPORARY) {
      if (!suspendFormData.endsAt) return false;
      if (new Date(suspendFormData.endsAt) <= new Date()) return false;
    }
    return true;
  }, [suspendFormData]);

  const isSendFormValid = useMemo(() => {
    if (!sendFormData.message.trim()) return false;
    const needsSubject = sendFormData.type === CommunicationType.EMAIL || sendFormData.type === CommunicationType.IN_APP;
    if (needsSubject && !sendFormData.subject.trim()) return false;
    return true;
  }, [sendFormData]);

  // --- Data loading ---

  const { data: usersData, isLoading: loadingUsers } = useGetAllUsersQuery(
    { page: usersPage, limit: PAGE_SIZE, search: debouncedSearch || undefined },
    { skip: !!selectedUser }
  );
  const users = usersData?.data ?? [];
  const usersTotal = usersData?.total ?? 0;

  const [fetchActivityLogs] = useLazyGetUserActivityLogsQuery();
  const [fetchSuspensions] = useLazyGetUserSuspensionsQuery();
  const [fetchCommunications] = useLazyGetUserCommunicationsQuery();
  const [fetchUserStatistics] = useLazyGetUserStatisticsQuery();
  const [suspendUser] = useSuspendUserMutation();
  const [liftSuspension] = useLiftSuspensionMutation();
  const [sendCommunication] = useSendCommunicationMutation();

  const loadActivityLogs = useCallback(async (userId: string, page: number = 1) => {
    setLoadingActivity(true);
    try {
      setActivityError(null);
      const result = await fetchActivityLogs({
        userId,
        page,
        limit: PAGE_SIZE,
        ...activityFilters,
      });
      setActivityLogs(result.data?.data || []);
      setActivityTotal(result.data?.total || 0);
      setActivityPage(page);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadActivityLogs'));
      setActivityError(message);
      showToast(message, 'error');
    } finally {
      setLoadingActivity(false);
    }
  }, [activityFilters, t, showToast, fetchActivityLogs]);

  const loadSuspensions = useCallback(async (userId: string) => {
    setLoadingSuspensions(true);
    try {
      setSuspensionsError(null);
      const result = await fetchSuspensions({ userId, includeInactive: true });
      setSuspensions(result.data || []);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadSuspensions'));
      setSuspensionsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingSuspensions(false);
    }
  }, [t, showToast, fetchSuspensions]);

  const loadCommunications = useCallback(async (userId: string, page: number = 1) => {
    setLoadingCommunications(true);
    try {
      setCommunicationsError(null);
      const result = await fetchCommunications({ userId, page, limit: PAGE_SIZE });
      setCommunications(result.data?.data || []);
      setCommunicationsTotal(result.data?.total || 0);
      setCommunicationsPage(page);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadCommunications'));
      setCommunicationsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingCommunications(false);
    }
  }, [t, showToast, fetchCommunications]);

  const loadTabData = useCallback((userId: string, tab: string, force = false) => {
    if (!force && loadedTabsRef.current.has(tab)) return;
    loadedTabsRef.current.add(tab);
    if (tab === 'activity') loadActivityLogs(userId, 1);
    else if (tab === 'suspensions') loadSuspensions(userId);
    else if (tab === 'communications') loadCommunications(userId, 1);
  }, [loadActivityLogs, loadSuspensions, loadCommunications]);

  // --- Effects ---

  // Re-fetch activity when filter changes
  useEffect(() => {
    if (selectedUser && activeTab === 'activity') {
      loadActivityLogs(selectedUser.id, 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityFilters]);

  // Load tab data on tab switch (cached)
  useEffect(() => {
    if (selectedUser) loadTabData(selectedUser.id, activeTab);
  }, [activeTab, selectedUser, loadTabData]);

  // --- Handlers ---

  const selectUser = async (user: User) => {
    setSelectedUser(user);
    loadedTabsRef.current = new Set();

    try {
      const result = await fetchUserStatistics(user.id);
      setUserStats(result.data ?? null);
    } catch (error: any) {
      showToast(getApiErrorMessage(error, t('errors.generic')), 'error');
    }

    loadTabData(user.id, activeTab, true);
  };

  const deselectUser = () => {
    setSelectedUser(null);
    setUserStats(null);
    loadedTabsRef.current = new Set();
  };

  const handleSuspendUser = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      await suspendUser({
        userId: selectedUser.id,
        suspensionData: {
          suspensionType: suspendFormData.suspensionType,
          reason: suspendFormData.reason,
          reasonDetails: suspendFormData.reasonDetails,
          endsAt: suspendFormData.endsAt || undefined,
        },
      }).unwrap();
      showToast(t('admin.userSuspendedSuccess'), 'success');
      setShowSuspendConfirm(false);
      setShowSuspendModal(false);
      setSuspendFormData(INITIAL_SUSPEND_FORM);
      loadSuspensions(selectedUser.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToSuspendUser'));
      if (message) showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLiftSuspension = useCallback(async (suspensionId: string) => {
    if (!selectedUser) return;
    try {
      await liftSuspension({ suspensionId, liftReason: t('admin.manuallyLiftedByAdmin') }).unwrap();
      showToast(t('admin.suspensionLiftedSuccess'), 'success');
      loadSuspensions(selectedUser.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLiftSuspension'));
      if (message) showToast(message, 'error');
    }
  }, [selectedUser, t, showToast, loadSuspensions, liftSuspension]);

  const handleSendCommunication = async () => {
    if (!selectedUser) return;
    setIsSubmitting(true);
    try {
      await sendCommunication({
        userId: selectedUser.id,
        communicationData: sendFormData,
      }).unwrap();
      showToast(t('admin.communicationSentSuccess'), 'success');
      setShowSendModal(false);
      setSendFormData(INITIAL_SEND_FORM);
      loadCommunications(selectedUser.id, 1);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToSendCommunication'));
      if (message) showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Stats ---

  const statsItems = useMemo(() => {
    if (!userStats) return null;
    const totalListings = userStats.listings?.total ?? userStats.totalListings ?? 0;
    const activeListings = userStats.listings?.active ?? userStats.activeListings ?? 0;
    const totalTransactions = userStats.transactions?.total ?? userStats.totalTransactions ?? 0;
    const activePromotions = userStats.activePromotions ?? 0;
    const createdAt = typeof userStats.accountAge === 'object' && userStats.accountAge !== null
      ? formatDateOnly(userStats.accountAge.createdAt)
      : String(userStats.accountAge ?? '-');
    const lastLogin = userStats.lastLoginAt || userStats.lastActive || null;

    return [
      { label: t('admin.totalListings'), value: totalListings, color: 'text-indigo-600', bg: 'bg-indigo-50' },
      { label: t('admin.activeListings'), value: activeListings, color: 'text-blue-600', bg: 'bg-blue-50' },
      { label: t('admin.transactions'), value: totalTransactions, color: 'text-emerald-600', bg: 'bg-emerald-50' },
      { label: t('admin.activePromotions'), value: activePromotions, color: 'text-purple-600', bg: 'bg-purple-50' },
      { label: t('admin.accountAge'), value: createdAt, color: 'text-orange-600', bg: 'bg-orange-50' },
      { label: t('admin.lastLogin'), value: lastLogin ? formatDateOnly(lastLogin) : t('admin.never'), color: 'text-gray-600', bg: 'bg-gray-50' },
    ];
  }, [userStats, t]);

  // --- Column definitions ---

  const userColumns: Column<User>[] = useMemo(() => [
    {
      key: 'name',
      label: t('common.name'),
      render: (_: any, user: User) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
            {(user.profileData?.firstName?.[0] || user.mobileNumber[0]).toUpperCase()}
          </div>
          <div>
            <div className="font-medium text-gray-900">{getUserDisplayName(user)}</div>
            {user.profileData?.email && (
              <div className="text-xs text-gray-500">{user.profileData.email}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'mobileNumber',
      label: t('common.phone'),
      render: (_: any, user: User) => (
        <span className="text-sm text-gray-600">{user.mobileNumber}</span>
      ),
    },
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_: any, user: User) => (
        <span className="text-sm text-gray-500">{formatDateOnly(user.createdAt)}</span>
      ),
      sortable: true,
    },
  ], [t]);

  const activityColumns: Column<UserActivityLog>[] = useMemo(() => [
    {
      key: 'activityType',
      label: t('admin.type'),
      render: (_: any, log: UserActivityLog) => (
        <Badge variant={getActivityBadgeVariant(log.activityType)}>
          {getActivityLabel(log.activityType)}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'description',
      label: t('common.description'),
      render: (_: any, log: UserActivityLog) => (
        <div className="text-sm text-gray-900">{log.description || '-'}</div>
      ),
    },
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_: any, log: UserActivityLog) => (
        <div className="text-sm text-gray-600">{formatDateOnly(log.createdAt)}</div>
      ),
      sortable: true,
    },
    {
      key: 'ipAddress',
      label: t('admin.ipAddress'),
      render: (_: any, log: UserActivityLog) => (
        <div className="text-sm text-gray-500">{log.ipAddress || '-'}</div>
      ),
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, activityTypeLabels]);

  const suspensionColumns: Column<UserSuspension>[] = useMemo(() => [
    {
      key: 'status',
      label: t('admin.status'),
      render: (_: any, s: UserSuspension) => (
        <Badge variant={!s.isActive ? 'gray' : s.suspensionType === SuspensionType.PERMANENT ? 'error' : 'warning'}>
          {s.isActive ? t('admin.active') : t('admin.lifted')}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'suspensionType',
      label: t('admin.suspensionType'),
      render: (_: any, s: UserSuspension) => (
        <div className="text-sm font-medium">{s.suspensionType}</div>
      ),
      sortable: true,
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_: any, s: UserSuspension) => (
        <div>
          <p className="text-sm text-gray-900 font-medium">{getSuspensionReasonLabel(s.reason)}</p>
          {s.reasonDetails && <p className="text-xs text-gray-600 mt-1">{s.reasonDetails}</p>}
        </div>
      ),
    },
    {
      key: 'dates',
      label: t('common.date'),
      render: (_: any, s: UserSuspension) => (
        <div className="text-xs text-gray-500 space-y-1">
          <div>{t('admin.created')}: {formatDateOnly(s.createdAt)}</div>
          {s.endsAt && <div>{t('admin.ends')}: {formatDateOnly(s.endsAt)}</div>}
          {s.liftedAt && <div>{t('admin.lifted')}: {formatDateOnly(s.liftedAt)}</div>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right' as const,
      render: (_: any, s: UserSuspension) =>
        s.isActive ? (
          <Button variant="success" size="sm" icon={<CheckIcon className="w-4 h-4" />} onClick={() => handleLiftSuspension(s.id)}>
            {t('admin.liftSuspension')}
          </Button>
        ) : null,
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, handleLiftSuspension, suspensionReasonLabels]);

  const communicationColumns: Column<UserCommunication>[] = useMemo(() => [
    {
      key: 'type',
      label: t('admin.type'),
      render: (_: any, c: UserCommunication) => <Badge variant="gray">{c.type}</Badge>,
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_: any, c: UserCommunication) => {
        const variant = (c.status === 'DELIVERED' || c.status === 'READ') ? 'success'
          : c.status === 'FAILED' ? 'error'
          : c.status === 'SENT' ? 'info' : 'warning';
        return <Badge variant={variant as any}>{c.status}</Badge>;
      },
      sortable: true,
    },
    {
      key: 'subject',
      label: t('admin.subject'),
      render: (_: any, c: UserCommunication) => (
        <div>
          {c.subject && <h4 className="font-medium text-gray-900 mb-1">{c.subject}</h4>}
          <p className="text-sm text-gray-700 line-clamp-2">{c.message}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_: any, c: UserCommunication) => (
        <div className="text-sm text-gray-600">{formatDateOnly(c.createdAt)}</div>
      ),
      sortable: true,
    },
  ], [t]);

  // --- Render ---

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.userManagementTitle')}
        description={t('admin.userManagementDescription')}
        action={selectedUser ? { label: t('admin.changeUser'), onClick: deselectUser, variant: 'secondary' } : undefined}
      />

      {/* User Search */}
      {!selectedUser ? (
        <Card>
          <CardTitle className="mb-4">{t('admin.selectUser')}</CardTitle>
          <div className="mb-4">
            <Input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={t('admin.searchUsers')}
            />
          </div>
          <DataTable
            columns={userColumns}
            data={users}
            loading={loadingUsers}
            onRowClick={selectUser}
            rowClassName={() => 'cursor-pointer hover:bg-indigo-50'}
            pagination={{ page: usersPage, pageSize: PAGE_SIZE, total: usersTotal, onPageChange: setUsersPage }}
            emptyTitle={t('admin.noUsersFound')}
            emptyDescription={t('admin.noUsersFoundDescription')}
            rowKey={(user) => user.id}
          />
        </Card>
      ) : (
        <>
          {/* User Profile Header */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold text-white">
                    {(selectedUser.profileData?.firstName?.[0] || selectedUser.mobileNumber[0]).toUpperCase()}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-gray-900">{getUserDisplayName(selectedUser)}</h2>
                    {userStats?.isCurrentlySuspended && (
                      <Badge variant="error">{t('admin.currentlySuspended')}</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5">
                    <span>{selectedUser.mobileNumber}</span>
                    {selectedUser.profileData?.email && (
                      <>
                        <span className="text-gray-300">|</span>
                        <span>{selectedUser.profileData.email}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          {statsItems && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {statsItems.map((stat) => (
                <div key={stat.label} className={`${stat.bg} rounded-lg px-4 py-3 border border-gray-100`}>
                  <div className={`text-lg font-semibold ${stat.color} truncate`}>{stat.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Tabs */}
          <Tabs
            tabs={[
              { id: 'activity', label: t('admin.activityLogs') },
              { id: 'suspensions', label: t('admin.userSuspensions') },
              { id: 'communications', label: t('admin.communications') },
            ]}
            activeTab={activeTab}
            onChange={(tabId) => setActiveTab(tabId as typeof activeTab)}
          />

          {/* Activity Logs */}
          {activeTab === 'activity' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <CardTitle>{t('admin.activityLogs')}</CardTitle>
                <Select
                  value={activityFilters.activityType || ''}
                  onChange={(e) => setActivityFilters({ activityType: (e.target.value || undefined) as ActivityType | undefined })}
                  className="w-48"
                  options={[
                    { value: '', label: t('admin.allTypes') },
                    ...Object.values(ActivityType).map((type) => ({ value: type, label: getActivityLabel(type) })),
                  ]}
                />
              </div>
              <DataTable
                columns={activityColumns}
                data={activityLogs}
                loading={loadingActivity}
                error={activityError}
                onRetry={() => { loadedTabsRef.current.delete('activity'); loadTabData(selectedUser.id, 'activity', true); }}
                pagination={{ page: activityPage, pageSize: PAGE_SIZE, total: activityTotal, onPageChange: (p) => loadActivityLogs(selectedUser.id, p) }}
                emptyTitle={t('admin.noActivityLogs')}
                emptyDescription={t('admin.noActivityLogsDescription')}
                rowKey={(log) => log.id}
              />
            </Card>
          )}

          {/* Suspensions */}
          {activeTab === 'suspensions' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <CardTitle>{t('admin.userSuspensions')}</CardTitle>
                <Button variant="primary" icon={<AddIcon className="w-4 h-4" />} onClick={() => setShowSuspendModal(true)}>
                  {t('admin.suspendUser')}
                </Button>
              </div>
              <DataTable
                columns={suspensionColumns}
                data={suspensions}
                loading={loadingSuspensions}
                error={suspensionsError}
                onRetry={() => { loadedTabsRef.current.delete('suspensions'); loadTabData(selectedUser.id, 'suspensions', true); }}
                emptyTitle={t('admin.noSuspensions')}
                emptyDescription={t('admin.noSuspensionsDescription')}
                rowKey={(s) => s.id}
              />
            </Card>
          )}

          {/* Communications */}
          {activeTab === 'communications' && (
            <Card>
              <div className="flex items-center justify-between mb-4">
                <CardTitle>{t('admin.communications')}</CardTitle>
                <Button variant="primary" icon={<AddIcon className="w-4 h-4" />} onClick={() => setShowSendModal(true)}>
                  {t('admin.sendMessage')}
                </Button>
              </div>
              <DataTable
                columns={communicationColumns}
                data={communications}
                loading={loadingCommunications}
                error={communicationsError}
                onRetry={() => { loadedTabsRef.current.delete('communications'); loadTabData(selectedUser.id, 'communications', true); }}
                pagination={{ page: communicationsPage, pageSize: PAGE_SIZE, total: communicationsTotal, onPageChange: (p) => loadCommunications(selectedUser.id, p) }}
                emptyTitle={t('admin.noCommunications')}
                emptyDescription={t('admin.noCommunicationsDescription')}
                rowKey={(c) => c.id}
              />
            </Card>
          )}
        </>
      )}

      {/* Suspend Modal */}
      {showSuspendModal && (
        <Modal isOpen onClose={() => !isSubmitting && setShowSuspendModal(false)} title={t('admin.suspendUser')} size="md">
          <div className="space-y-4">
            <Select
              label={t('admin.suspensionType')}
              value={suspendFormData.suspensionType}
              onChange={(e) => setSuspendFormData({ ...suspendFormData, suspensionType: e.target.value as SuspensionType })}
              options={[
                { value: SuspensionType.TEMPORARY, label: t('admin.temporary') },
                { value: SuspensionType.PERMANENT, label: t('admin.permanent') },
              ]}
            />
            <Select
              label={t('admin.reason')}
              value={suspendFormData.reason}
              onChange={(e) => setSuspendFormData({ ...suspendFormData, reason: e.target.value as SuspensionReason })}
              options={Object.values(SuspensionReason).map((reason) => ({ value: reason, label: getSuspensionReasonLabel(reason) }))}
            />
            <Input
              label={t('admin.reasonDetails')}
              type="textarea"
              value={suspendFormData.reasonDetails}
              onChange={(e) => setSuspendFormData({ ...suspendFormData, reasonDetails: e.target.value })}
              rows={3}
              placeholder={t('admin.additionalNotes') + '...'}
            />
            {suspendFormData.suspensionType === SuspensionType.TEMPORARY && (
              <Input
                label={t('admin.endsAt')}
                type="datetime-local"
                value={suspendFormData.endsAt}
                onChange={(e) => setSuspendFormData({ ...suspendFormData, endsAt: e.target.value })}
              />
            )}
            <div className="flex space-x-3 pt-4">
              <Button variant="ghost" className="flex-1" onClick={() => setShowSuspendModal(false)} disabled={isSubmitting}>
                {t('common.cancel')}
              </Button>
              <Button variant="primary" className="flex-1" disabled={!isSuspendFormValid} onClick={() => setShowSuspendConfirm(true)}>
                {t('admin.suspend')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Suspend Confirmation */}
      {showSuspendConfirm && selectedUser && (
        <ConfirmModal
          isOpen={showSuspendConfirm}
          onClose={() => !isSubmitting && setShowSuspendConfirm(false)}
          onConfirm={handleSuspendUser}
          type="warning"
          title={t('admin.suspendUser')}
          message={t('admin.confirmSuspension')}
          isLoading={isSubmitting}
          details={
            <div className="text-sm text-gray-600 space-y-1 mt-2">
              <p><strong>{t('common.name')}:</strong> {getUserDisplayName(selectedUser)}</p>
              <p><strong>{t('admin.reason')}:</strong> {getSuspensionReasonLabel(suspendFormData.reason)}</p>
              <p><strong>{t('admin.suspensionType')}:</strong> {suspendFormData.suspensionType}</p>
            </div>
          }
        />
      )}

      {/* Send Communication Modal */}
      {showSendModal && (
        <Modal isOpen onClose={() => !isSubmitting && setShowSendModal(false)} title={t('admin.sendMessage')} size="md">
          <div className="space-y-4">
            <Select
              label={t('admin.type')}
              value={sendFormData.type}
              onChange={(e) => setSendFormData({ ...sendFormData, type: e.target.value as CommunicationType })}
              options={[
                { value: CommunicationType.EMAIL, label: t('common.email') },
                { value: CommunicationType.SMS, label: t('admin.sms') },
                { value: CommunicationType.IN_APP, label: t('admin.inApp') },
                { value: CommunicationType.PUSH, label: t('admin.pushNotification') },
              ]}
            />
            {(sendFormData.type === CommunicationType.EMAIL || sendFormData.type === CommunicationType.IN_APP) && (
              <Input
                label={t('common.subject')}
                type="text"
                value={sendFormData.subject}
                onChange={(e) => setSendFormData({ ...sendFormData, subject: e.target.value })}
                placeholder={t('common.subject') + '...'}
              />
            )}
            <Input
              label={t('common.message')}
              type="textarea"
              value={sendFormData.message}
              onChange={(e) => setSendFormData({ ...sendFormData, message: e.target.value })}
              rows={4}
              placeholder={t('admin.yourMessage')}
            />
            <div className="flex space-x-3 pt-4">
              <Button variant="ghost" className="flex-1" onClick={() => setShowSendModal(false)} disabled={isSubmitting}>
                {t('common.cancel')}
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleSendCommunication} disabled={!isSendFormValid} isLoading={isSubmitting}>
                {t('admin.send')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
