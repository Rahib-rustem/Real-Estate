import { useState, useEffect } from 'react';
import { User, PaginatedResponse } from '@apartments/shared';
import * as api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import { DataTable, PageHeader, Button, Badge, Card, ConfirmModal, Input, Select, type Column, EditIcon, DeleteIcon, SearchIcon, RefreshIcon } from '../components';

export function Users() {
  const { t } = useI18n();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showTierModal, setShowTierModal] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'new' | 'verified' | 'premium' | 'agent'>('new');
  const [tierUpdating, setTierUpdating] = useState(false);
  const [editFormData, setEditFormData] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    userType: 'owner' | 'agent';
    isVerified: boolean;
  }>({
    firstName: '',
    lastName: '',
    email: '',
    userType: 'owner',
    isVerified: false,
  });

  useEffect(() => {
    loadUsers();
  }, [page]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getAllUsers({ page, limit, search: searchTerm || undefined });
      console.log('API Response:', response);
      console.log('Response data:', response.data);
      console.log('Response type:', typeof response.data);
      console.log('Is array:', Array.isArray(response.data));
      
      // Handle both array and paginated response formats
      let usersData = [];
      let totalCount = 0;
      let totalPagesCount = 0;
      
      if (Array.isArray(response)) {
        // If response is directly an array
        usersData = response;
        totalCount = response.length;
        totalPagesCount = 1;
      } else if (response && response.data) {
        // If response has data property (paginated)
        usersData = Array.isArray(response.data) ? response.data : [];
        totalCount = response.total || usersData.length;
        totalPagesCount = response.totalPages || Math.ceil(totalCount / limit);
      } else if (response && typeof response === 'object') {
        // If response is an object, try to convert to array
        usersData = Object.values(response).filter(item => item && typeof item === 'object' && item.id);
        totalCount = usersData.length;
        totalPagesCount = Math.ceil(totalCount / limit);
      }
      
      console.log('Setting users:', usersData);
      setUsers(usersData);
      setTotal(totalCount);
      setTotalPages(totalPagesCount);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  function handleSelectAll() {
    if (selectedIds.size === users.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map(u => u.id)));
    }
  }

  function handleSelectUser(id: string) {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  }

  async function handleBulkDelete() {
    if (selectedIds.size === 0) {
      showToast(t('admin.noUsersSelected'), 'warning');
      return;
    }

    if (!confirm(t('admin.confirmBulkDeleteUsers', { count: selectedIds.size }))) {
      return;
    }

    try {
      setBulkDeleting(true);
      await api.bulkDeleteUsers(Array.from(selectedIds));
      showToast(t('admin.usersDeleted', { count: selectedIds.size }), 'success');
      setSelectedIds(new Set());
      await loadUsers();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    } finally {
      setBulkDeleting(false);
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setEditFormData({
      firstName: user.profileData?.firstName || '',
      lastName: user.profileData?.lastName || '',
      email: user.profileData?.email || '',
      userType: user.userType || 'owner',
      isVerified: user.isVerified || false,
    });
    setShowEditModal(true);
    setError(null);
  };

  const handleUpdate = async () => {
    if (!selectedUser) return;

    setError(null);
    try {
      await api.updatePublicUser(selectedUser.id, {
        profileData: {
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          email: editFormData.email,
        },
        userType: editFormData.userType,
        isVerified: editFormData.isVerified,
      });

      showToast(t('admin.userUpdated'), 'success');
      setShowEditModal(false);
      loadUsers();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
    }
  };

  const handleDeleteClick = (user: User) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
    setError(null);
  };

  const handleDelete = async () => {
    if (!selectedUser) return;

    setError(null);
    try {
      await api.deletePublicUser(selectedUser.id);
      showToast(t('admin.userDeleted'), 'success');
      setShowDeleteModal(false);
      loadUsers();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
    }
  };

  const handleTierClick = (user: User) => {
    setSelectedUser(user);
    setSelectedTier((user.tier || 'new') as 'new' | 'verified' | 'premium' | 'agent');
    setShowTierModal(true);
    setError(null);
  };

  const handleTierUpgrade = async () => {
    if (!selectedUser) return;

    setError(null);
    setTierUpdating(true);
    try {
      await api.upgradeUserTier(selectedUser.id, selectedTier);
      showToast('User tier updated successfully', 'success');
      setShowTierModal(false);
      loadUsers();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
    } finally {
      setTierUpdating(false);
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'select',
      label: '',
      render: (_, user) => (
        <input
          type="checkbox"
          checked={selectedIds.has(user.id)}
          onChange={() => handleSelectUser(user.id)}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
      ),
      sortable: false,
    },
    {
      key: 'name',
      label: t('common.name'),
      render: (_, user) => (
        <div>
          <div className="font-medium text-gray-900">
            {user.profileData?.firstName || ''} {user.profileData?.lastName || ''}
          </div>
          <div className="text-sm text-gray-500">{user.mobileNumber}</div>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'email',
      label: t('common.email'),
      render: (_, user) => (
        <div className="text-sm text-gray-900">{user.profileData?.email || '-'}</div>
      ),
      sortable: true,
    },
    {
      key: 'userType',
      label: t('admin.userType'),
      render: (_, user) => (
        <Badge variant={user.userType === 'agent' ? 'primary' : 'gray'}>
          {user.userType === 'agent' ? t('listings.agent') : t('listings.owner')}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'tier',
      label: t('admin.tier'),
      render: (_, user) => {
        const tierVariant = user.tier === 'agent' ? 'primary' : 
                           user.tier === 'premium' ? 'info' : 
                           user.tier === 'verified' ? 'success' : 'gray';
        return (
          <Badge variant={tierVariant}>
            {user.tier ? user.tier.toUpperCase() : 'NEW'}
          </Badge>
        );
      },
      sortable: true,
    },
    {
      key: 'isVerified',
      label: t('admin.verified'),
      render: (_, user) => (
        <Badge variant={user.isVerified ? 'success' : 'gray'}>
          {user.isVerified ? t('common.yes') : t('common.no')}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'createdAt',
      label: t('admin.createdAt'),
      render: (_, user) => (
        <div className="text-sm text-gray-600">{formatDate(user.createdAt)}</div>
      ),
      sortable: true,
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, user) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<EditIcon className="w-4 h-4" />}
            onClick={() => handleEdit(user)}
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleTierClick(user)}
          >
            {t('admin.tier')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<DeleteIcon className="w-4 h-4" />}
            onClick={() => handleDeleteClick(user)}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
      sortable: false,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.users')}
        description={t('admin.manageAllUsers')}
      />

      {/* Search and Filters */}
      <Card padding="md">
        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <Input
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (setPage(1), loadUsers())}
              icon={<SearchIcon className="w-5 h-5" />}
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshIcon className="w-4 h-4" />}
            onClick={() => {
              setPage(1);
              loadUsers();
            }}
          >
            {t('common.update')}
          </Button>
          {selectedIds.size > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              isLoading={bulkDeleting}
            >
              {t('common.delete')} ({selectedIds.size})
            </Button>
          )}
        </div>
      </Card>

      {error && (
        <div className="bg-gradient-to-r from-red-50 to-red-50/50 border-l-4 border-red-500 p-4 rounded-xl shadow-sm">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      {/* Users Table */}
      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={selectedIds.size === users.length && users.length > 0}
            onChange={handleSelectAll}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">{t('common.selectAll')}</span>
        </label>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
        }}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noUsersFound')}
      />

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-200/50 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">{t('admin.editUser')}</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setError(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg">
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">{error}</span>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('common.firstName')}
                </label>
                <input
                  type="text"
                  value={editFormData.firstName}
                  onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder={t('common.firstNamePlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('common.lastName')}
                </label>
                <input
                  type="text"
                  value={editFormData.lastName}
                  onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder={t('common.lastNamePlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('common.email')}
                </label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder={t('common.emailPlaceholder')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('admin.userType')}
                </label>
                <select
                  value={editFormData.userType}
                  onChange={(e) => setEditFormData({ ...editFormData, userType: e.target.value as 'owner' | 'agent' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="owner">{t('listings.owner')}</option>
                  <option value="agent">{t('listings.agent')}</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editFormData.isVerified}
                    onChange={(e) => setEditFormData({ ...editFormData, isVerified: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  <span className="text-sm font-medium text-gray-700">{t('admin.verified')}</span>
                </label>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('common.phone')}
                </label>
                <input
                  type="tel"
                  value={selectedUser.mobileNumber}
                  readOnly
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                />
                <p className="mt-1 text-xs text-gray-500">{t('admin.mobileNumberCannotBeChanged')}</p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleUpdate}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                {t('common.update')}
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setError(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setError(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('admin.deleteUser')}
        message={selectedUser ? t('admin.confirmDeleteUser', {
          name: selectedUser.profileData?.firstName || selectedUser.mobileNumber,
        }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Tier Upgrade Modal */}
      {showTierModal && selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-200/50 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Change User Tier</h2>
              <button
                onClick={() => {
                  setShowTierModal(false);
                  setError(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg">
                <div className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">{error}</span>
                </div>
              </div>
            )}

            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                Change tier for{' '}
                <span className="font-semibold">
                  {selectedUser.profileData?.firstName || selectedUser.mobileNumber}
                </span>
              </p>
              <p className="text-sm text-gray-600 mb-2">Current tier: <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                selectedUser.tier === 'agent'
                  ? 'bg-purple-100 text-purple-800'
                  : selectedUser.tier === 'premium'
                  ? 'bg-indigo-100 text-indigo-800'
                  : selectedUser.tier === 'verified'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>{selectedUser.tier ? selectedUser.tier.toUpperCase() : 'NEW'}</span></p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select New Tier</label>
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value as 'new' | 'verified' | 'premium' | 'agent')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="new">NEW - 3 listings, 5/week, manual approval</option>
                <option value="verified">VERIFIED - 10 listings, 20/week, auto-approved</option>
                <option value="premium">PREMIUM - 50 listings, 100/week, auto-approved</option>
                <option value="agent">AGENT - Unlimited listings, auto-approved</option>
              </select>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-blue-900 mb-2">Tier Limits</h3>
              <div className="text-xs text-indigo-800 space-y-1">
                {selectedTier === 'new' && (
                  <>
                    <p>• Maximum 3 active listings</p>
                    <p>• Maximum 5 listings per week</p>
                    <p>• Requires manual approval</p>
                    <p>• Listings expire after 30 days</p>
                  </>
                )}
                {selectedTier === 'verified' && (
                  <>
                    <p>• Maximum 10 active listings</p>
                    <p>• Maximum 20 listings per week</p>
                    <p>• Auto-approved listings</p>
                    <p>• Listings expire after 60 days</p>
                  </>
                )}
                {selectedTier === 'premium' && (
                  <>
                    <p>• Maximum 50 active listings</p>
                    <p>• Maximum 100 listings per week</p>
                    <p>• Auto-approved listings</p>
                    <p>• Listings expire after 90 days</p>
                  </>
                )}
                {selectedTier === 'agent' && (
                  <>
                    <p>• Unlimited active listings</p>
                    <p>• Unlimited listings per week</p>
                    <p>• Auto-approved listings</p>
                    <p>• Listings expire after 90 days</p>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleTierUpgrade}
                disabled={tierUpdating}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {tierUpdating ? 'Updating...' : 'Update Tier'}
              </button>
              <button
                onClick={() => {
                  setShowTierModal(false);
                  setError(null);
                }}
                disabled={tierUpdating}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

