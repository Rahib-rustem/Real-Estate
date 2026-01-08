import { useState, useEffect } from 'react';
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
} from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Badge, Card, CardHeader, CardTitle, CardContent, DataTable, ConfirmModal, Select, Input, EmptyState, Skeleton, type Column } from '../components';

export function UserManagement() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'activity' | 'suspensions' | 'communications'>('activity');
  const { showToast } = useToast();

  // User search and selection
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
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

  // Suspensions
  const [suspensions, setSuspensions] = useState<UserSuspension[]>([]);
  const [loadingSuspensions, setLoadingSuspensions] = useState(false);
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
  }, [searchQuery]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const result = await getAllUsers({ search: searchQuery, limit: 10 });
      setUsers(result.data);
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to load users', 'error');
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
      console.error('Failed to load user statistics:', error);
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
      const result = await getUserActivityLogs(userId, {
        page: activityPage,
        limit: 20,
        ...activityFilters,
      });
      setActivityLogs(result.data);
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to load activity logs', 'error');
    } finally {
      setLoadingActivity(false);
    }
  };

  // Load suspensions
  const loadSuspensions = async (userId: string) => {
    setLoadingSuspensions(true);
    try {
      const result = await getUserSuspensions(userId, true);
      setSuspensions(result);
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to load suspensions', 'error');
    } finally {
      setLoadingSuspensions(false);
    }
  };

  // Load communications
  const loadCommunications = async (userId: string) => {
    setLoadingCommunications(true);
    try {
      const result = await getUserCommunications(userId, {
        page: communicationsPage,
        limit: 20,
      });
      setCommunications(result.data);
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to load communications', 'error');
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
      showToast(error.response?.data?.message || 'Failed to suspend user', 'error');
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
      showToast(error.response?.data?.message || 'Failed to lift suspension', 'error');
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
      showToast(error.response?.data?.message || 'Failed to send communication', 'error');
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
          <input
            type="text"
            placeholder={t('admin.searchByNameOrMobile')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {loadingUsers ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => selectUser(user)}
                  className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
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
                </button>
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
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('activity')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'activity'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {t('admin.activityLogs')}
              </button>
              <button
                onClick={() => setActiveTab('suspensions')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'suspensions'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {t('admin.userSuspensions')}
              </button>
              <button
                onClick={() => setActiveTab('communications')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'communications'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {t('admin.communications')}
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'activity' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{t('admin.activityLogs')}</h3>
                  <div className="flex items-center space-x-4">
                    <select
                      value={activityFilters.activityType || ''}
                      onChange={(e) =>
                        setActivityFilters({
                          ...activityFilters,
                          activityType: e.target.value as ActivityType | undefined,
                        })
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="">{t('admin.allTypes')}</option>
                      {Object.values(ActivityType).map((type) => (
                        <option key={type} value={type}>
                          {type.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {loadingActivity ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  </div>
                ) : activityLogs.length > 0 ? (
                  <div className="space-y-4">
                    {activityLogs.map((log) => (
                      <div key={log.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getActivityTypeColor(
                            log.activityType,
                          )}`}
                        >
                          {log.activityType.replace(/_/g, ' ')}
                        </span>
                        <div className="flex-1">
                          {log.description && <p className="text-sm text-gray-900">{log.description}</p>}
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{formatDate(log.createdAt)}</span>
                            {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">{t('admin.noActivityLogs')}</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'suspensions' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{t('admin.userSuspensions')}</h3>
                  <button
                    onClick={() => setShowSuspendModal(true)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    {t('admin.suspendUser')}
                  </button>
                </div>
              </div>
              <div className="p-6">
                {loadingSuspensions ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  </div>
                ) : suspensions.length > 0 ? (
                  <div className="space-y-4">
                    {suspensions.map((suspension) => (
                      <div key={suspension.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-medium ${getSuspensionColor(
                                  suspension,
                                )}`}
                              >
                                {suspension.isActive ? t('admin.active') : t('admin.lifted')}
                              </span>
                              <span className="text-sm font-medium">{suspension.suspensionType}</span>
                            </div>
                            <p className="text-sm text-gray-900 font-medium mb-1">
                              {t('admin.reason')}: {suspension.reason.replace(/_/g, ' ')}
                            </p>
                            {suspension.reasonDetails && (
                              <p className="text-sm text-gray-600 mb-2">{suspension.reasonDetails}</p>
                            )}
                            <div className="text-xs text-gray-500 space-y-1">
                              <div>{t('admin.created')}: {formatDate(suspension.createdAt)}</div>
                              {suspension.endsAt && <div>{t('admin.ends')}: {formatDate(suspension.endsAt)}</div>}
                              {suspension.liftedAt && (
                                <div>{t('admin.lifted')}: {formatDate(suspension.liftedAt)}</div>
                              )}
                            </div>
                          </div>
                          {suspension.isActive && (
                            <Button
                              variant="success"
                              size="sm"
                              icon={<CheckIcon className="w-4 h-4" />}
                              onClick={() => handleLiftSuspension(suspension.id)}
                            >
                              {t('admin.liftSuspension')}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">{t('admin.noSuspensions')}</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'communications' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{t('admin.communications')}</h3>
                  <button
                    onClick={() => setShowSendModal(true)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    {t('admin.sendMessage')}
                  </button>
                </div>
              </div>
              <div className="p-6">
                {loadingCommunications ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  </div>
                ) : communications.length > 0 ? (
                  <div className="space-y-4">
                    {communications.map((comm) => (
                      <div key={comm.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-medium text-gray-500">{comm.type}</span>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${getCommunicationStatusColor(
                                comm.status,
                              )}`}
                            >
                              {comm.status}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">{formatDate(comm.createdAt)}</span>
                        </div>
                        {comm.subject && (
                          <h4 className="font-medium text-gray-900 mb-2">{comm.subject}</h4>
                        )}
                        <p className="text-sm text-gray-700">{comm.message}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">{t('admin.noCommunications')}</div>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* Suspend Modal */}
      {showSuspendModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t('admin.suspendUser')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.suspensionType')}</label>
                <select
                  value={suspendFormData.suspensionType}
                  onChange={(e) =>
                    setSuspendFormData({
                      ...suspendFormData,
                      suspensionType: e.target.value as SuspensionType,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value={SuspensionType.TEMPORARY}>{t('admin.temporary')}</option>
                  <option value={SuspensionType.PERMANENT}>{t('admin.permanent')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.reason')}</label>
                <select
                  value={suspendFormData.reason}
                  onChange={(e) =>
                    setSuspendFormData({
                      ...suspendFormData,
                      reason: e.target.value as SuspensionReason,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  {Object.values(SuspensionReason).map((reason) => (
                    <option key={reason} value={reason}>
                      {reason.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.reasonDetails')}</label>
                <textarea
                  value={suspendFormData.reasonDetails}
                  onChange={(e) =>
                    setSuspendFormData({ ...suspendFormData, reasonDetails: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder={t('admin.additionalNotes') + '...'}
                />
              </div>
              {suspendFormData.suspensionType === SuspensionType.TEMPORARY && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.endsAt')}</label>
                  <input
                    type="datetime-local"
                    value={suspendFormData.endsAt}
                    onChange={(e) =>
                      setSuspendFormData({ ...suspendFormData, endsAt: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              )}
            </div>
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowSuspendModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSuspendUser}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                {t('admin.suspend')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Communication Modal */}
      {showSendModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t('admin.sendMessage')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.type')}</label>
                <select
                  value={sendFormData.type}
                  onChange={(e) =>
                    setSendFormData({ ...sendFormData, type: e.target.value as CommunicationType })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value={CommunicationType.EMAIL}>{t('common.email')}</option>
                  <option value={CommunicationType.SMS}>{t('admin.sms')}</option>
                  <option value={CommunicationType.IN_APP}>{t('admin.inApp')}</option>
                  <option value={CommunicationType.PUSH}>{t('admin.pushNotification')}</option>
                </select>
              </div>
              {(sendFormData.type === CommunicationType.EMAIL ||
                sendFormData.type === CommunicationType.IN_APP) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.subject')}</label>
                  <input
                    type="text"
                    value={sendFormData.subject}
                    onChange={(e) => setSendFormData({ ...sendFormData, subject: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder={t('common.subject') + '...'}
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.message')}</label>
                <textarea
                  value={sendFormData.message}
                  onChange={(e) => setSendFormData({ ...sendFormData, message: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder={t('admin.yourMessage')}
                />
              </div>
            </div>
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowSendModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSendCommunication}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                {t('admin.send')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
