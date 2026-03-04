import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User } from '@apartments/shared';
import * as api from '../../../lib/api';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { DataTable, PageHeader, Button, Badge, Card, ConfirmModal, Input, Select, Modal, Checkbox, Alert, Skeleton, type Column, EditIcon, DeleteIcon, SearchIcon, RefreshIcon, SaveIcon, DownloadIcon } from '../../../shared/components';
import { downloadCSV, type ExportColumn } from '../../../shared/utils/export';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';

export function UsersView() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const autoOpenHandled = useRef(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const deleteModal = useConfirmModal();
  const bulkDeleteModal = useConfirmModal();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const {
    page,
    setPage,
    pageSize: limit,
    setPageSize: setLimit,
    search: searchTerm,
    setSearch: setSearchTerm,
    debouncedSearch,
  } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [trustUpdating, setTrustUpdating] = useState<string | null>(null); // User ID being updated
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
  }, [page, debouncedSearch, limit]);

  // Auto-open edit modal when navigating with ?userId= query param (from notifications)
  useEffect(() => {
    const targetUserId = searchParams.get('userId');
    if (!targetUserId || loading || autoOpenHandled.current) return;

    autoOpenHandled.current = true;

    // Try to find the user in the currently loaded list
    const found = users.find((u) => u.id === targetUserId);
    if (found) {
      handleEdit(found);
    } else {
      // User not on current page — fetch all users searching by ID
      api.getAllUsers({ page: 1, limit: 1, search: targetUserId }).then((response) => {
        const fetched = Array.isArray(response) ? response : (response.data || []);
        const user = fetched.find((u: User) => u.id === targetUserId);
        if (user) {
          handleEdit(user);
        }
      }).catch(() => {
        // silently ignore — user may have been deleted
      });
    }
  }, [loading, users, searchParams]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getAllUsers({ page, limit, search: debouncedSearch || undefined });
      // Handle both array and paginated response formats
      let usersData = [];
      let totalCount = 0;
      if (Array.isArray(response)) {
        // If response is directly an array
        usersData = response;
        totalCount = response.length;
      } else if (response && response.data) {
        // If response has data property (paginated)
        usersData = Array.isArray(response.data) ? response.data : [];
        totalCount = response.total || usersData.length;
      } else if (response && typeof response === 'object') {
        // If response is an object, try to convert to array
        usersData = Object.values(response).filter(item => item && typeof item === 'object' && item.id);
        totalCount = usersData.length;
      }
      
      setUsers(usersData);
      setTotal(totalCount);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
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

  function requestBulkDelete() {
    if (selectedIds.size === 0) {
      showToast(t('admin.noUsersSelected'), 'warning');
      return;
    }
    bulkDeleteModal.open();
  }

  async function confirmBulkDelete() {
    if (selectedIds.size === 0) return;
    try {
      setBulkDeleting(true);
      await api.bulkDeleteUsers(Array.from(selectedIds));
      showToast(t('admin.usersDeleted', { count: selectedIds.size }), 'success');
      setSelectedIds(new Set());
      bulkDeleteModal.close();
      await loadUsers();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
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
      if (searchParams.has('userId')) {
        searchParams.delete('userId');
        setSearchParams(searchParams, { replace: true });
      }
      loadUsers();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
    }
  };

  const handleDeleteClick = (user: User) => {
    setSelectedUser(user);
    deleteModal.open();
    setError(null);
  };

  const handleDelete = async () => {
    if (!selectedUser) return;

    setError(null);
    try {
      await api.deletePublicUser(selectedUser.id);
      showToast(t('admin.userDeleted'), 'success');
      deleteModal.close();
      loadUsers();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
    }
  };

  // Trust/Untrust user for auto-moderation (bina.az style)
  const handleToggleTrust = async (user: User) => {
    const isTrusted = (user as any).isTrustedForAutoModeration;

    try {
      setTrustUpdating(user.id);

      if (isTrusted) {
        await api.untrustUser(user.id);
        showToast(t('admin.userUntrusted'), 'success');
      } else {
        await api.trustUser(user.id);
        showToast(t('admin.userTrusted'), 'success');
      }

      loadUsers();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    } finally {
      setTrustUpdating(null);
    }
  };

  // Export columns for CSV
  const exportColumns: ExportColumn<User>[] = [
    { key: 'name', label: t('common.name'), render: (_, user) => `${user.profileData?.firstName || ''} ${user.profileData?.lastName || ''}`.trim() || user.mobileNumber },
    { key: 'mobileNumber', label: t('common.phone') },
    { key: 'email', label: t('common.email'), render: (_, user) => user.profileData?.email || '' },
    { key: 'userType', label: t('admin.userType'), render: (_, user) => user.userType === 'agent' ? t('listings.agent') : t('listings.owner') },
    { key: 'tier', label: t('admin.tier'), render: (_, user) => user.tier ? user.tier.toUpperCase() : 'NEW' },
    { key: 'isVerified', label: t('admin.verified'), render: (_, user) => user.isVerified ? t('common.yes') : t('common.no') },
    { key: 'isTrusted', label: t('admin.autoModeration'), render: (_, user) => (user as any).isTrustedForAutoModeration ? t('admin.trusted') : t('admin.notTrusted') },
    { key: 'createdAt', label: t('admin.createdAt'), render: (_, user) => formatDate(user.createdAt) },
  ];

  async function handleExport() {
    try {
      setExporting(true);
      const allUsers: User[] = [];
      let currentPage = 1;
      let hasMore = true;
      
      while (hasMore) {
        const response = await api.getAllUsers({ page: currentPage, limit: 100, search: debouncedSearch || undefined });
        const pageUsers = Array.isArray(response) ? response : (response.data || []);
        allUsers.push(...pageUsers);
        hasMore = pageUsers.length === 100;
        currentPage++;
      }
      
      const filename = `users-${new Date().toISOString().split('T')[0]}`;
      downloadCSV(allUsers, exportColumns, filename);
      showToast(t('admin.exportSuccess', { count: allUsers.length, defaultValue: `${allUsers.length} users exported` }), 'success');
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setExporting(false);
    }
  }

  const columns: Column<User>[] = useMemo(() => [
    {
      key: 'select',
      label: '',
      render: (_, user) => (
        <Checkbox
          checked={selectedIds.has(user.id)}
          onChange={() => handleSelectUser(user.id)}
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
      key: 'isTrusted',
      label: t('admin.autoModeration'),
      render: (_, user) => {
        const isTrusted = (user as any).isTrustedForAutoModeration;
        return (
          <Badge variant={isTrusted ? 'success' : 'warning'}>
            {isTrusted ? t('admin.trusted') : t('admin.notTrusted')}
          </Badge>
        );
      },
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
      render: (_, user) => {
        const isTrusted = (user as any).isTrustedForAutoModeration;
        const isUpdatingTrust = trustUpdating === user.id;

        return (
          <div className="flex gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => handleEdit(user)}
            >
              {t('common.edit')}
            </Button>
            <Button
              variant={isTrusted ? 'danger' : 'primary'}
              size="sm"
              onClick={() => handleToggleTrust(user)}
              disabled={isUpdatingTrust}
              isLoading={isUpdatingTrust}
              title={isTrusted ? t('admin.untrustTooltip') : t('admin.trustTooltip')}
            >
              {isTrusted ? t('admin.untrust') : t('admin.trust')}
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
        );
      },
      sortable: false,
    },
  ], [t, selectedIds, formatDate, handleSelectUser, handleEdit, handleDeleteClick, handleToggleTrust, trustUpdating]);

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
        title={t('admin.users')}
        description={t('admin.manageAllUsers')}
        action={{
          label: t('common.export'),
          onClick: handleExport,
          variant: 'ghost',
          icon: <DownloadIcon className="w-5 h-5" />,
          disabled: exporting,
          isLoading: exporting,
        }}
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
            onClick={requestBulkDelete}
            disabled={bulkDeleting}
            disabledReason={t('common.processing')}
              isLoading={bulkDeleting}
          >
              {t('common.delete')} ({selectedIds.size})
            </Button>
        )}
      </div>
      </Card>

      {/* Users Table */}
      <div className="mb-4">
        <Checkbox
          label={t('common.selectAll')}
          checked={selectedIds.size === users.length && users.length > 0}
          indeterminate={selectedIds.size > 0 && selectedIds.size < users.length}
          onChange={handleSelectAll}
        />
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        error={error}
        onRetry={loadUsers}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-users"
        showLastUpdated={true}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
          onPageSizeChange: (nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          },
        }}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noUsersFound')}
      />

      {/* Edit Modal */}
      {showEditModal && selectedUser && (
        <Modal
          isOpen={showEditModal}
          onClose={() => {
                  setShowEditModal(false);
                  setError(null);
                  if (searchParams.has('userId')) {
                    searchParams.delete('userId');
                    setSearchParams(searchParams, { replace: true });
                  }
                }}
          title={t('admin.editUser')}
          size="lg"
        >
          <div className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            <Input
              label={t('common.firstName')}
                  type="text"
                  value={editFormData.firstName}
                  onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                  placeholder={t('common.firstNamePlaceholder')}
                />

            <Input
              label={t('common.lastName')}
                  type="text"
                  value={editFormData.lastName}
                  onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })}
                  placeholder={t('common.lastNamePlaceholder')}
                />

            <Input
              label={t('common.email')}
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  placeholder={t('common.emailPlaceholder')}
                />

            <Select
              label={t('admin.userType')}
                  value={editFormData.userType}
                  onChange={(e) => setEditFormData({ ...editFormData, userType: e.target.value as 'owner' | 'agent' })}
              options={[
                { value: 'owner', label: t('listings.owner') },
                { value: 'agent', label: t('listings.agent') },
              ]}
            />

              <div>
                <Checkbox
                  label={t('admin.verified')}
                  checked={editFormData.isVerified}
                  onChange={(e) => setEditFormData({ ...editFormData, isVerified: e.target.checked })}
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
              <Input
                label={t('common.phone')}
                  type="tel"
                  value={selectedUser.mobileNumber}
                  readOnly
                className="bg-gray-100 cursor-not-allowed"
                />
                <p className="mt-1 text-xs text-gray-500">{t('admin.mobileNumberCannotBeChanged')}</p>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                variant="primary"
                className="flex-1"
                icon={<SaveIcon className="w-4 h-4" />}
                onClick={handleUpdate}
              >
                {t('common.update')}
              </Button>
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => {
                  setShowEditModal(false);
                  setError(null);
                  if (searchParams.has('userId')) {
                    searchParams.delete('userId');
                    setSearchParams(searchParams, { replace: true });
                  }
                }}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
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

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={bulkDeleteModal.isOpen}
        onClose={bulkDeleteModal.close}
        onConfirm={confirmBulkDelete}
        type="delete"
        title={t('admin.deleteUser')}
        message={t('admin.confirmBulkDeleteUsers', { count: selectedIds.size })}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        isLoading={bulkDeleting}
      />

    </div>
  );
}
