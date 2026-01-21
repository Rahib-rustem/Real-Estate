import { useState, useEffect, useMemo } from 'react';
import {
  getAllUsers,
  getUserActivityLogs,
  getUserSuspensions,
  suspendUser,
  liftSuspension,
  getUserCommunications,
  sendCommunication,
  getUserStatistics,
  User,
  UserActivityLog,
  UserSuspension,
  UserCommunication,
  UserStatistics,
  ActivityType,
  SuspensionType,
  SuspensionReason,
  CommunicationType,
  CommunicationStatus,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Button, Badge, Card, CardHeader, CardTitle, CardContent, DataTable, ConfirmModal, Select, Input, Modal, Tabs, type Column, SearchIcon, AddIcon, CheckIcon } from '../../../shared/components';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';

export function UserManagementView() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'activity' | 'suspensions' | 'communications'>('activity');
  const { showToast } = useToast();

  // User search and selection
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 300);
  const [showUserSearch, setShowUserSearch] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Activity logs
  const [activityLogs, setActivityLogs] = useState<UserActivityLog[]>([]);
  const [activityPage] = useState(1);
  const [activityFilters, setActivityFilters] = useState<{
    activityType?: ActivityType;
    startDate?: string;
    endDate?: string;
  }>({});
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);

  // Suspensions
  const [suspensions, setSuspensions] = useState<UserSuspension[]>([]);
  const [loadingSuspensions, setLoadingSuspensions] = useState(false);
  const [suspensionsError, setSuspensionsError] = useState<string | null>(null);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendFormData, setSuspendFormData] = useState({
    suspensionType: SuspensionType.TEMPORARY,
    reason: SuspensionReason.OTHER,
    reasonDetails: '',
    endsAt: '',
  });

  // Communications
  const [communications, setCommunications] = useState<UserCommunication[]>([]);
  const [communicationsPage] = useState(1);
  const [loadingCommunications, setLoadingCommunications] = useState(false);
  const [communicationsError, setCommunicationsError] = useState<string | null>(null);
  const [showSendModal, setShowSendModal] = useState(false);
  const [sendFormData, setSendFormData] = useState({
    type: CommunicationType.EMAIL,
    subject: '',
    message: '',
  });

  // User statistics
  const [userStats, setUserStats] = useState<UserStatistics | null>(null);

  // Load users for search
  useEffect(() => {
    if (showUserSearch) {
      loadUsers();
    }
  }, [debouncedSearchQuery]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const result = await getAllUsers({ search: debouncedSearchQuery, limit: 10 });
      setUsers(result.data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadUsers'));
      if (message) {
        showToast(message, 'error');
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  const selectUser = async (user: User) => {
    setSelectedUser(user);
    setShowUserSearch(false);

    // Load user statistics
    try {
      const stats = await getUserStatistics(user.id);
      setUserStats(stats);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      showToast(message, 'error');
    }

    // Load data based on active tab
    if (activeTab === 'activity') {
      loadActivityLogs(user.id);
    } else if (activeTab === 'suspensions') {
      loadSuspensions(user.id);
    } else if (activeTab === 'communications') {
      loadCommunications(user.id);
    }
  };

  // Load activity logs
  const loadActivityLogs = async (userId: string) => {
    setLoadingActivity(true);
    try {
      setActivityError(null);
      const result = await getUserActivityLogs(userId, {
        page: activityPage,
        limit: 20,
        ...activityFilters,
      });
      setActivityLogs(result.data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadActivityLogs'));
      setActivityError(message);
      showToast(message, 'error');
    } finally {
      setLoadingActivity(false);
    }
  };

  // Load suspensions
  const loadSuspensions = async (userId: string) => {
    setLoadingSuspensions(true);
    try {
      setSuspensionsError(null);
      const result = await getUserSuspensions(userId, true);
      setSuspensions(result);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadSuspensions'));
      setSuspensionsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingSuspensions(false);
    }
  };

  // Load communications
  const loadCommunications = async (userId: string) => {
    setLoadingCommunications(true);
    try {
      setCommunicationsError(null);
      const result = await getUserCommunications(userId, {
        page: communicationsPage,
        limit: 20,
      });
      setCommunications(result.data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadCommunications'));
      setCommunicationsError(message);
      showToast(message, 'error');
    } finally {
      setLoadingCommunications(false);
    }
  };

  // Handle suspend user
  const handleSuspendUser = async () => {
    if (!selectedUser) return;

    try {
      await suspendUser(selectedUser.id, {
        suspensionType: suspendFormData.suspensionType,
        reason: suspendFormData.reason,
        reasonDetails: suspendFormData.reasonDetails,
        endsAt: suspendFormData.endsAt || undefined,
      });
      showToast('User suspended successfully', 'success');
      setShowSuspendModal(false);
      setSuspendFormData({
        suspensionType: SuspensionType.TEMPORARY,
        reason: SuspensionReason.OTHER,
        reasonDetails: '',
        endsAt: '',
      });
      loadSuspensions(selectedUser.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToSuspendUser'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  // Handle lift suspension
  const handleLiftSuspension = async (suspensionId: string) => {
    if (!selectedUser) return;

    try {
      await liftSuspension(suspensionId, 'Manually lifted by admin');
      showToast('Suspension lifted successfully', 'success');
      loadSuspensions(selectedUser.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLiftSuspension'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  // Handle send communication
  const handleSendCommunication = async () => {
    if (!selectedUser) return;

    try {
      await sendCommunication(selectedUser.id, {
        type: sendFormData.type,
        subject: sendFormData.subject,
        message: sendFormData.message,
      });
      showToast('Communication sent successfully', 'success');
      setShowSendModal(false);
      setSendFormData({
        type: CommunicationType.EMAIL,
        subject: '',
        message: '',
      });
      loadCommunications(selectedUser.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToSendCommunication'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  // Load data when tab changes
  useEffect(() => {
    if (selectedUser) {
      if (activeTab === 'activity') {
        loadActivityLogs(selectedUser.id);
      } else if (activeTab === 'suspensions') {
        loadSuspensions(selectedUser.id);
      } else if (activeTab === 'communications') {
        loadCommunications(selectedUser.id);
      }
    }
  }, [activeTab, activityPage, communicationsPage, activityFilters]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActivityTypeColor = (type: ActivityType) => {
    const colors: Record<string, string> = {
      LOGIN: 'bg-indigo-100 text-indigo-800',
      LOGOUT: 'bg-gray-100 text-gray-800',
      PASSWORD_CHANGE: 'bg-yellow-100 text-yellow-800',
      LISTING_CREATED: 'bg-green-100 text-green-800',
      LISTING_UPDATED: 'bg-indigo-100 text-indigo-800',
      LISTING_DELETED: 'bg-red-100 text-red-800',
      LISTING_APPROVED: 'bg-green-100 text-green-800',
      LISTING_REJECTED: 'bg-red-100 text-red-800',
      PROMOTION_PURCHASED: 'bg-purple-100 text-purple-800',
      TRANSACTION_COMPLETED: 'bg-green-100 text-green-800',
      ACCOUNT_SUSPENDED: 'bg-red-100 text-red-800',
      ACCOUNT_UNSUSPENDED: 'bg-green-100 text-green-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getSuspensionColor = (suspension: UserSuspension) => {
    if (!suspension.isActive) return 'bg-gray-100 text-gray-600';
    if (suspension.suspensionType === SuspensionType.PERMANENT) return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const getCommunicationStatusColor = (status: CommunicationStatus) => {
    const colors: Record<string, string> = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      SENT: 'bg-indigo-100 text-indigo-800',
      DELIVERED: 'bg-green-100 text-green-800',
      FAILED: 'bg-red-100 text-red-800',
      READ: 'bg-purple-100 text-purple-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const activityColumns = useMemo(() => [
    {
      key: 'activityType',
      label: t('admin.type'),
      render: (_: any, log: UserActivityLog) => {
        const variant =
          log.activityType.includes('CREATED') || log.activityType.includes('APPROVED')
            ? 'success'
            : log.activityType.includes('DELETED') || log.activityType.includes('REJECTED')
            ? 'error'
            : log.activityType.includes('UPDATED')
            ? 'info'
            : 'gray';
        return (
          <Badge variant={variant as any}>
            {log.activityType.replace(/_/g, ' ')}
          </Badge>
        );
      },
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
        <div className="text-sm text-gray-600">{formatDate(log.createdAt)}</div>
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
  ], [t, formatDate]);

  const suspensionColumns = useMemo(() => [
    {
      key: 'status',
      label: t('admin.status'),
      render: (_: any, suspension: UserSuspension) => (
        <Badge
          variant={
            !suspension.isActive
              ? 'gray'
              : suspension.suspensionType === SuspensionType.PERMANENT
              ? 'error'
              : 'warning'
          }
        >
          {suspension.isActive ? t('admin.active') : t('admin.lifted')}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'suspensionType',
      label: t('admin.suspensionType'),
      render: (_: any, suspension: UserSuspension) => (
        <div className="text-sm font-medium">{suspension.suspensionType}</div>
      ),
      sortable: true,
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_: any, suspension: UserSuspension) => (
        <div>
          <p className="text-sm text-gray-900 font-medium">
            {suspension.reason.replace(/_/g, ' ')}
          </p>
          {suspension.reasonDetails && (
            <p className="text-xs text-gray-600 mt-1">{suspension.reasonDetails}</p>
          )}
        </div>
      ),
    },
    {
      key: 'dates',
      label: t('common.date'),
      render: (_: any, suspension: UserSuspension) => (
        <div className="text-xs text-gray-500 space-y-1">
          <div>{t('admin.created')}: {formatDate(suspension.createdAt)}</div>
          {suspension.endsAt && <div>{t('admin.ends')}: {formatDate(suspension.endsAt)}</div>}
          {suspension.liftedAt && (
            <div>{t('admin.lifted')}: {formatDate(suspension.liftedAt)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_: any, suspension: UserSuspension) =>
        suspension.isActive ? (
          <Button
            variant="success"
            size="sm"
            icon={<CheckIcon className="w-4 h-4" />}
            onClick={() => handleLiftSuspension(suspension.id)}
          >
            {t('admin.liftSuspension')}
          </Button>
        ) : null,
    },
  ], [t, formatDate, handleLiftSuspension]);

  const communicationColumns = useMemo(() => [
    {
      key: 'type',
      label: t('admin.type'),
      render: (_: any, comm: UserCommunication) => (
        <Badge variant="gray">{comm.type}</Badge>
      ),
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_: any, comm: UserCommunication) => {
        const variant =
          comm.status === 'DELIVERED' || comm.status === 'READ'
            ? 'success'
            : comm.status === 'FAILED'
            ? 'error'
            : comm.status === 'SENT'
            ? 'info'
            : 'warning';
        return <Badge variant={variant as any}>{comm.status}</Badge>;
      },
      sortable: true,
    },
    {
      key: 'subject',
      label: t('admin.subject'),
      render: (_: any, comm: UserCommunication) => (
        <div>
          {comm.subject && (
            <h4 className="font-medium text-gray-900 mb-1">{comm.subject}</h4>
          )}
          <p className="text-sm text-gray-700">{comm.message}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_: any, comm: UserCommunication) => (
        <div className="text-sm text-gray-600">{formatDate(comm.createdAt)}</div>
      ),
      sortable: true,
    },
  ], [t, formatDate]);

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.userManagementTitle')}
        description={t('admin.userManagementDescription')}
        action={
          selectedUser
            ? {
                label: t('admin.changeUser'),
                onClick: () => {
                  setSelectedUser(null);
                  setShowUserSearch(true);
                  setUserStats(null);
                },
                variant: 'secondary',
              }
            : undefined
        }
      />

      {/* User Search/Selection */}
      {showUserSearch ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4">{t('admin.selectUser')}</h2>
          <Input
            type="text"
            placeholder={t('admin.searchByNameOrMobile')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<SearchIcon className="w-4 h-4" />}
          />
          {loadingUsers ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {users.map((user) => (
                <Card key={user.id} padding="none">
                  <Button
                    variant="ghost"
                    onClick={() => selectUser(user)}
                    className="w-full justify-between text-left h-auto px-4 py-4"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <div className="font-medium">
                          {user.profileData?.firstName && user.profileData?.lastName
                            ? `${user.profileData.firstName} ${user.profileData.lastName}`
                            : user.mobileNumber}
                        </div>
                        <div className="text-sm text-gray-500">{user.mobileNumber}</div>
                        {user.profileData?.email && (
                          <div className="text-sm text-gray-500">{user.profileData.email}</div>
                        )}
                      </div>
                      <svg
                        className="w-5 h-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </Button>
                </Card>
              ))}
              {users.length === 0 && searchQuery && (
                <div className="text-center py-8 text-gray-500">{t('admin.noUsersFound')}</div>
              )}
            </div>
          )}
        </div>
      ) : selectedUser ? (
        <>
          {/* Selected User Info + Stats */}
          <div className="bg-gradient-to-r from-indigo-50 to-indigo-50 rounded-xl border border-blue-100 p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">
                    {selectedUser.profileData?.firstName?.[0] || selectedUser.mobileNumber[0]}
                  </span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedUser.profileData?.firstName && selectedUser.profileData?.lastName
                      ? `${selectedUser.profileData.firstName} ${selectedUser.profileData.lastName}`
                      : selectedUser.mobileNumber}
                  </h2>
                  <p className="text-gray-600">{selectedUser.mobileNumber}</p>
                  {selectedUser.profileData?.email && (
                    <p className="text-gray-600">{selectedUser.profileData.email}</p>
                  )}
                </div>
              </div>
              {userStats && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-indigo-600">{userStats.totalListings}</div>
                    <div className="text-xs text-gray-600">{t('admin.totalListings')}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{userStats.totalTransactions}</div>
                    <div className="text-xs text-gray-600">{t('admin.transactions')}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">₼{userStats.totalRevenue}</div>
                    <div className="text-xs text-gray-600">{t('admin.revenue')}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs
            tabs={[
              { id: 'activity', label: t('admin.activityLogs') },
              { id: 'suspensions', label: t('admin.userSuspensions') },
              { id: 'communications', label: t('admin.communications') },
            ]}
            activeTab={activeTab}
            onChange={(tabId) => setActiveTab(tabId as 'activity' | 'suspensions' | 'communications')}
          />

          {/* Tab Content */}
          {activeTab === 'activity' && (
            <Card padding="none">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{t('admin.activityLogs')}</CardTitle>
                  <Select
                    value={activityFilters.activityType || ''}
                    onChange={(e) =>
                      setActivityFilters({
                        ...activityFilters,
                        activityType: e.target.value as ActivityType | undefined,
                      })
                    }
                    className="w-48"
                    options={[
                      { value: '', label: t('admin.allTypes') },
                      ...Object.values(ActivityType).map((type) => ({
                        value: type,
                        label: type.replace(/_/g, ' '),
                      })),
                    ]}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={activityColumns}
                  data={activityLogs}
                  loading={loadingActivity}
                  error={activityError}
                  onRetry={() => selectedUser && loadActivityLogs(selectedUser.id)}
                  filterable={true}
                  searchable={true}
                  searchPlaceholder={t('common.search')}
                  enableSavedViews={true}
                  viewStorageKey="admin-user-activity"
                  virtualize={true}
                  showLastUpdated={true}
                  emptyTitle={t('admin.noActivityLogs')}
                  emptyDescription={t('admin.noActivityLogsDescription')}
                />
              </CardContent>
            </Card>
          )}

          {activeTab === 'suspensions' && (
            <Card padding="none">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{t('admin.userSuspensions')}</CardTitle>
                  <Button
                    variant="primary"
                    icon={<AddIcon className="w-4 h-4" />}
                    onClick={() => setShowSuspendModal(true)}
                  >
                    {t('admin.suspendUser')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={suspensionColumns}
                  data={suspensions}
                  loading={loadingSuspensions}
                  error={suspensionsError}
                  onRetry={() => selectedUser && loadSuspensions(selectedUser.id)}
                  filterable={true}
                  searchable={true}
                  searchPlaceholder={t('common.search')}
                  enableSavedViews={true}
                  viewStorageKey="admin-user-suspensions"
                  virtualize={true}
                  showLastUpdated={true}
                  emptyTitle={t('admin.noSuspensions')}
                  emptyDescription={t('admin.noSuspensionsDescription')}
                />
              </CardContent>
            </Card>
          )}

          {activeTab === 'communications' && (
            <Card padding="none">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{t('admin.communications')}</CardTitle>
                  <Button
                    variant="primary"
                    icon={<AddIcon className="w-4 h-4" />}
                    onClick={() => setShowSendModal(true)}
                  >
                    {t('admin.sendMessage')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={communicationColumns}
                  data={communications}
                  loading={loadingCommunications}
                  error={communicationsError}
                  onRetry={() => selectedUser && loadCommunications(selectedUser.id)}
                  filterable={true}
                  searchable={true}
                  searchPlaceholder={t('common.search')}
                  enableSavedViews={true}
                  viewStorageKey="admin-user-communications"
                  virtualize={true}
                  showLastUpdated={true}
                  emptyTitle={t('admin.noCommunications')}
                  emptyDescription={t('admin.noCommunicationsDescription')}
                />
              </CardContent>
            </Card>
          )}
        </>
      ) : null}

      {/* Suspend Modal */}
      {showSuspendModal && (
        <Modal
          isOpen={showSuspendModal}
          onClose={() => setShowSuspendModal(false)}
          title={t('admin.suspendUser')}
          size="md"
        >
          <div className="space-y-4">
            <Select
              label={t('admin.suspensionType')}
              value={suspendFormData.suspensionType}
              onChange={(e) =>
                setSuspendFormData({
                  ...suspendFormData,
                  suspensionType: e.target.value as SuspensionType,
                })
              }
              options={[
                { value: SuspensionType.TEMPORARY, label: t('admin.temporary') },
                { value: SuspensionType.PERMANENT, label: t('admin.permanent') },
              ]}
            />
            <Select
              label={t('admin.reason')}
              value={suspendFormData.reason}
              onChange={(e) =>
                setSuspendFormData({
                  ...suspendFormData,
                  reason: e.target.value as SuspensionReason,
                })
              }
              options={Object.values(SuspensionReason).map((reason) => ({
                value: reason,
                label: reason.replace(/_/g, ' '),
              }))}
            />
            <Input
              label={t('admin.reasonDetails')}
              type="textarea"
              value={suspendFormData.reasonDetails}
              onChange={(e) =>
                setSuspendFormData({ ...suspendFormData, reasonDetails: e.target.value })
              }
              rows={3}
              placeholder={t('admin.additionalNotes') + '...'}
            />
            {suspendFormData.suspensionType === SuspensionType.TEMPORARY && (
              <Input
                label={t('admin.endsAt')}
                type="datetime-local"
                value={suspendFormData.endsAt}
                onChange={(e) =>
                  setSuspendFormData({ ...suspendFormData, endsAt: e.target.value })
                }
              />
            )}
            <div className="flex space-x-3 pt-4">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => setShowSuspendModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={handleSuspendUser}
              >
                {t('admin.suspend')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Send Communication Modal */}
      {showSendModal && (
        <Modal
          isOpen={showSendModal}
          onClose={() => setShowSendModal(false)}
          title={t('admin.sendMessage')}
          size="md"
        >
          <div className="space-y-4">
            <Select
              label={t('admin.type')}
              value={sendFormData.type}
              onChange={(e) =>
                setSendFormData({ ...sendFormData, type: e.target.value as CommunicationType })
              }
              options={[
                { value: CommunicationType.EMAIL, label: t('common.email') },
                { value: CommunicationType.SMS, label: t('admin.sms') },
                { value: CommunicationType.IN_APP, label: t('admin.inApp') },
                { value: CommunicationType.PUSH, label: t('admin.pushNotification') },
              ]}
            />
            {(sendFormData.type === CommunicationType.EMAIL ||
              sendFormData.type === CommunicationType.IN_APP) && (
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
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => setShowSendModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={handleSendCommunication}
              >
                {t('admin.send')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
