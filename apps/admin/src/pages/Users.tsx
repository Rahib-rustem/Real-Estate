import { useState, useEffect } from 'react';
import { User, PaginatedResponse } from '@apartments/shared';
import * as api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent">
            {t('admin.users')}
          </h1>
          <p className="text-gray-600 mt-2 font-medium">{t('admin.manageAllUsers')}</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-gray-200/50 p-4 border border-gray-200/50 flex gap-4 items-center">
        <div className="flex-1 relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder={t('common.search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (setPage(1), loadUsers())}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
          />
        </div>
        <button
          onClick={() => {
            setPage(1);
            loadUsers();
          }}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
        >
          {t('common.update')}
        </button>
        {selectedIds.size > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
          >
            {bulkDeleting ? t('common.deleting') : `${t('common.delete')} (${selectedIds.size})`}
          </button>
        )}
      </div>

      {error && (
        <div className="bg-gradient-to-r from-red-50 to-red-50/50 border-l-4 border-red-500 p-4 rounded-xl shadow-sm">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-gray-200/50 overflow-hidden border border-gray-200/50">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === users.length && users.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('admin.user')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('common.phone')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('admin.userType')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Tier
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('common.status')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('admin.joined')}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  {t('common.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200/50">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-blue-50/30 transition-colors duration-150">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(user.id)}
                        onChange={() => handleSelectUser(user.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {user.profileData?.avatarUrl ? (
                            <img
                              className="h-10 w-10 rounded-full"
                              src={user.profileData.avatarUrl}
                              alt={user.profileData.firstName || user.mobileNumber}
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <span className="text-gray-600 font-medium">
                                {user.profileData?.firstName
                                  ? user.profileData.firstName.charAt(0).toUpperCase()
                                  : user.mobileNumber.slice(-1)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.profileData?.firstName || user.profileData?.lastName
                              ? `${user.profileData.firstName || ''} ${user.profileData.lastName || ''}`.trim()
                              : t('admin.noName')}
                          </div>
                          {user.profileData?.email && (
                            <div className="text-sm text-gray-500">{user.profileData.email}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{user.mobileNumber}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.userType === 'agent'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {user.userType === 'agent' ? t('listings.agent') : t('listings.owner')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.tier === 'agent'
                          ? 'bg-purple-100 text-purple-800'
                          : user.tier === 'premium'
                          ? 'bg-indigo-100 text-indigo-800'
                          : user.tier === 'verified'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {user.tier ? user.tier.toUpperCase() : 'NEW'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.isVerified
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {user.isVerified ? t('admin.verified') : t('admin.unverified')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="text-blue-600 hover:text-blue-900 transition-colors"
                          title={t('common.edit')}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleTierClick(user)}
                          className="text-purple-600 hover:text-purple-900 transition-colors"
                          title="Change Tier"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDeleteClick(user)}
                          className="text-red-600 hover:text-red-900 transition-colors"
                          title={t('common.delete')}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-gray-200/50 p-4 border border-gray-200/50">
          <div className="text-sm text-gray-700">
            {t('common.showing')} {(page - 1) * limit + 1} {t('common.to')} {Math.min(page * limit, total)} {t('common.of')} {total} {t('common.results')}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.previous')}
            </button>
            <div className="flex gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-4 py-2 border rounded-lg ${
                      page === pageNum
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.next')}
            </button>
          </div>
        </div>
      )}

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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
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
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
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
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-200/50 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">{t('admin.deleteUser')}</h2>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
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

            <p className="text-gray-700 mb-6">
              {t('admin.confirmDeleteUser', {
                name: selectedUser.profileData?.firstName || selectedUser.mobileNumber,
              })}
            </p>

            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                {t('common.delete')}
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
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

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h3 className="text-sm font-semibold text-blue-900 mb-2">Tier Limits</h3>
              <div className="text-xs text-blue-800 space-y-1">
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

