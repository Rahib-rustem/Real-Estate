import { useState, useEffect, useMemo } from 'react';
import {
  getAllAdminUsersWithRoles,
  getAllRoles,
  getAllPermissions,
  createAdminUserWithRole,
  updateAdminUser,
  deleteAdminUser,
  createRole,
  assignRoleToAdminUser,
  AdminUserWithRole,
  Role,
  Permission,
  CreateAdminUserWithRoleDto,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useAuth } from '../../../shared/contexts/AuthContext';
import { DataTable, PageHeader, Button, Badge, ConfirmModal, Input, Select, Modal, Checkbox, Radio, Alert, Skeleton, type Column, EditIcon, DeleteIcon, PlusIcon, SaveIcon } from '../../../shared/components';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';

export function AdminUsersView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const { isSuperAdmin } = useAuth();
  const [adminUsers, setAdminUsers] = useState<AdminUserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const deleteModal = useConfirmModal();
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUserWithRole | null>(null);
  const [editFormData, setEditFormData] = useState<{
    profileData: { firstName: string; lastName: string; email: string };
    password: string;
    isActive: boolean;
    roleId: string;
  }>({
    profileData: { firstName: '', lastName: '', email: '' },
    password: '',
    isActive: true,
    roleId: '',
  });
  const [editCreateNewRole, setEditCreateNewRole] = useState(false);
  const [editNewRoleName, setEditNewRoleName] = useState('');
  const [editNewRoleDescription, setEditNewRoleDescription] = useState('');
  const [editSelectedPermissions, setEditSelectedPermissions] = useState<string[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [formData, setFormData] = useState<CreateAdminUserWithRoleDto>({
    mobileNumber: '',
    password: '',
    profileData: {
      firstName: '',
      lastName: '',
      email: '',
    },
    roleId: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [createNewRole, setCreateNewRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDescription, setNewRoleDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);

  // Group permissions by module
  const groupedPermissions = permissions.reduce((acc, perm) => {
    const [module] = perm.key.split('.');
    if (!acc[module]) {
      acc[module] = [];
    }
    acc[module].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [users, rolesData, permissionsData] = await Promise.all([
        getAllAdminUsersWithRoles(),
        getAllRoles(),
        getAllPermissions(),
      ]);
      setAdminUsers(users);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleModuleToggle(module: string) {
    const modulePerms = groupedPermissions[module] || [];
    const modulePermIds = modulePerms.map((p) => p.id);
    const allSelected = modulePermIds.every((id) => selectedPermissions.includes(id));

    if (allSelected) {
      setSelectedPermissions(selectedPermissions.filter((id) => !modulePermIds.includes(id)));
    } else {
      setSelectedPermissions([...new Set([...selectedPermissions, ...modulePermIds])]);
    }
  }

  function handlePermissionToggle(permissionId: string) {
    if (selectedPermissions.includes(permissionId)) {
      setSelectedPermissions(selectedPermissions.filter((id) => id !== permissionId));
    } else {
      setSelectedPermissions([...selectedPermissions, permissionId]);
    }
  }

  async function handleCreate() {
    try {
      setError(null);
      if (!formData.mobileNumber || !formData.password) {
        setError(t('admin.fillMobileAndPassword'));
        return;
      }

      // Check if mobile number already exists
      const normalizedMobile = formData.mobileNumber.replace(/\D/g, '');
      const existingAdmin = adminUsers.find(
        (admin) => admin.mobileNumber.replace(/\D/g, '') === normalizedMobile,
      );
      if (existingAdmin) {
        setError(t('admin.mobileNumberExists'));
        return;
      }

      let roleId = formData.roleId;

      // If creating new role, create it first
      if (createNewRole) {
        if (!newRoleName || selectedPermissions.length === 0) {
          setError(t('errors.required'));
          return;
        }
        // Prevent creating super_admin role
        if (newRoleName.toLowerCase() === 'super_admin' || newRoleName.toLowerCase() === 'super admin') {
          setError(t('admin.cannotCreateSuperAdmin'));
          return;
        }
        // Check if role name already exists
        const existingRole = roles.find((r) => r.name.toLowerCase() === newRoleName.toLowerCase());
        if (existingRole) {
          setError(t('admin.roleNameExists', { name: newRoleName }));
          return;
        }
        try {
          const newRole = await createRole({
            name: newRoleName,
            description: newRoleDescription,
            permissionIds: selectedPermissions,
          });
          roleId = newRole.id;
          // Reload roles immediately after creating a new role so it appears in dropdown (bypass cache)
          const updatedRoles = await getAllRoles(false);
          setRoles(updatedRoles);
        } catch (err: any) {
          const errorMessage = getApiErrorMessage(err, t('errors.generic'));
          setError(errorMessage);
          return;
        }
      }

      if (!roleId) {
        setError(t('errors.required'));
        return;
      }

      // Prevent assigning super_admin role
      const selectedRole = roles.find((r) => r.id === roleId);
      if (selectedRole && selectedRole.name === 'super_admin') {
        setError(t('admin.cannotAssignSuperAdmin'));
        return;
      }

      await createAdminUserWithRole({
        ...formData,
        roleId,
      });
      setFormData({
        mobileNumber: '',
        password: '',
        profileData: { firstName: '', lastName: '', email: '' },
        roleId: '',
      });
      setCreateNewRole(false);
      setNewRoleName('');
      setNewRoleDescription('');
      setSelectedPermissions([]);
      setError(null);
      setShowCreateModal(false);
      // Show success toast after modal closes
      showToast(t('success.created'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      // Don't show toast when modal is open - error is shown in modal
      console.error(err);
    }
  }

  async function handleEdit(admin: AdminUserWithRole) {
    // Reload roles when opening edit modal to ensure we have latest roles (bypass cache)
    try {
      const updatedRoles = await getAllRoles(false);
      setRoles(updatedRoles);
    } catch (err) {
      console.error('Failed to reload roles:', err);
    }
    
    setSelectedAdmin(admin);
    setEditFormData({
      profileData: {
        firstName: admin.profileData?.firstName || '',
        lastName: admin.profileData?.lastName || '',
        email: admin.profileData?.email || '',
      },
      password: '',
      isActive: admin.isActive,
      roleId: admin.role?.id || '', // Pre-select current role
    });
    setEditCreateNewRole(false);
    setEditNewRoleName('');
    setEditNewRoleDescription('');
    setEditSelectedPermissions([]);
    setError(null);
    setShowEditModal(true);
  }

  async function handleUpdate() {
    if (!selectedAdmin) return;

    try {
      setError(null);

      // If creating new role, create it first
      let roleId = editFormData.roleId;
      if (editCreateNewRole) {
        if (!editNewRoleName || editSelectedPermissions.length === 0) {
          setError(t('errors.required'));
          return;
        }
        // Prevent creating super_admin role
        if (editNewRoleName.toLowerCase() === 'super_admin' || editNewRoleName.toLowerCase() === 'super admin') {
          setError(t('admin.cannotCreateSuperAdmin'));
          return;
        }
        // Check if role name already exists
        const existingRole = roles.find((r) => r.name.toLowerCase() === editNewRoleName.toLowerCase());
        if (existingRole) {
          setError(t('admin.roleNameExists', { name: editNewRoleName }));
          return;
        }
        try {
          const newRole = await createRole({
            name: editNewRoleName,
            description: editNewRoleDescription,
            permissionIds: editSelectedPermissions,
          });
          roleId = newRole.id;
          // Reload roles immediately after creating a new role so it appears in dropdown (bypass cache)
          const updatedRoles = await getAllRoles(false);
          setRoles(updatedRoles);
        } catch (err: any) {
          const errorMessage = getApiErrorMessage(err, t('errors.generic'));
          setError(errorMessage);
          return;
        }
      }

      // Prevent assigning super_admin role (unless current user is super admin and editing super admin)
      const isEditingSuperAdmin = selectedAdmin.role?.name === 'super_admin';
      if (roleId) {
        const selectedRole = roles.find((r) => r.id === roleId);
        if (selectedRole && selectedRole.name === 'super_admin' && (!isSuperAdmin || !isEditingSuperAdmin)) {
          setError(t('admin.cannotAssignSuperAdmin'));
          return;
        }
      }

      // Update admin user profile data
      const updateData: any = {
        profileData: editFormData.profileData,
        isActive: editFormData.isActive,
      };

      // Only include password if it's provided
      if (editFormData.password) {
        updateData.password = editFormData.password;
      }

      await updateAdminUser(selectedAdmin.id, updateData);

      // Update role if changed, or remove role if empty and different from current
      const roleChanged = roleId !== selectedAdmin.role?.id;
      const removingRole = !roleId && selectedAdmin.role?.id;
      if (roleChanged || removingRole) {
        // Pass empty string to remove role
        await assignRoleToAdminUser(selectedAdmin.id, roleId || null);
      }

      setShowEditModal(false);
      setSelectedAdmin(null);
      showToast(t('success.updated'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      console.error(err);
    }
  }

  async function handleDelete() {
    if (!selectedAdmin) return;

    try {
      setError(null);
      await deleteAdminUser(selectedAdmin.id);
      deleteModal.close();
      setSelectedAdmin(null);
      showToast(t('success.deleted'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  function handleDeleteClick(admin: AdminUserWithRole) {
    setSelectedAdmin(admin);
    setError(null);
    deleteModal.open();
  }

  const columns: Column<AdminUserWithRole>[] = useMemo(() => [
    {
      key: 'profileData',
      label: t('admin.user'),
      render: (_, admin) => (
        <div className="flex items-center">
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
            <span className="text-gray-600 font-medium">
              {admin.profileData?.firstName?.charAt(0)?.toUpperCase() || 'A'}
            </span>
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-gray-900">
              {admin.profileData?.firstName && admin.profileData?.lastName
                ? `${admin.profileData?.firstName} ${admin.profileData?.lastName}`
                : admin.mobileNumber}
            </div>
            {admin.profileData?.email && (
              <div className="text-sm text-gray-500">{admin.profileData.email}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'mobileNumber',
      label: t('common.phone'),
      render: (value) => <div className="text-sm text-gray-900">{value}</div>,
    },
    {
      key: 'role',
      label: t('admin.roles'),
      render: (_, admin) => (
        <div>
          {admin.role ? (
            <Badge variant={admin.role.name === 'super_admin' ? 'warning' : 'primary'}>
              {admin.role.name === 'super_admin' ? t('admin.superAdmin') : admin.role.name}
            </Badge>
          ) : (
            <Badge variant="gray">{t('admin.noRole')}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'permissions',
      label: t('admin.permissions'),
      render: (_, admin) => (
        <div>
          {admin.role ? (
            <>
              <div className="text-sm text-gray-900">
                {admin.role.permissions?.length || 0} {t('admin.permissions')}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {admin.role.permissions?.slice(0, 3).map((p) => p.key).join(', ')}
                {(admin.role.permissions?.length || 0) > 3 && '...'}
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">{t('admin.noPermission')}</div>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      label: t('common.status'),
      render: (value) => (
        <Badge variant={value ? 'success' : 'error'}>
          {value ? t('admin.active') : t('admin.inactive')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, admin) => {
        const isSuperAdminUser = admin.role?.name === 'super_admin';
        // Super admin users cannot be edited or deleted, even by super admin
        // Only non-super-admin users can be edited/deleted
        const canEdit = !isSuperAdminUser;
        const canDelete = !isSuperAdminUser;
        return (
          <div className="flex gap-2 items-center">
            {/* Edit button - only show for non-super-admin users */}
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                icon={<EditIcon className="w-4 h-4" />}
                onClick={() => handleEdit(admin)}
              >
                {t('common.edit')}
              </Button>
            )}
            {/* Delete button - only show for non-super-admin users */}
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                icon={<DeleteIcon className="w-4 h-4" />}
                onClick={() => handleDeleteClick(admin)}
              >
                {t('common.delete')}
              </Button>
            )}
            {/* Show translated badge for super_admin users instead of Edit/Delete buttons */}
            {isSuperAdminUser && (
              <span className="text-sm text-gray-600 font-medium">{t('admin.systemAdmin')}</span>
            )}
          </div>
        );
      },
    },
  ], [t, handleEdit, handleDeleteClick]);

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <Skeleton variant="text" width="40%" height={24} className="mb-4" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="text" width="100%" height={20} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.adminUsers')}
        description={t('admin.manageAdminUsers')}
        action={{
          label: t('admin.createAdmin'),
          onClick: async () => {
            // Reload roles when opening modal to ensure we have latest roles (bypass cache)
            try {
              const updatedRoles = await getAllRoles(false);
              setRoles(updatedRoles);
            } catch (err) {
              console.error('Failed to reload roles:', err);
            }
            setShowCreateModal(true);
          },
          variant: 'primary',
          icon: <PlusIcon className="w-5 h-5" />,
        }}
      />

      <DataTable
        columns={columns}
        data={adminUsers}
        loading={loading}
        error={error}
        onRetry={loadData}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-admin-users"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('admin.noAdminUsers')}
        emptyDescription={t('admin.noAdminUsersDescription')}
      />

      {/* Create Modal */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={async () => {
            // Reload roles when closing modal to ensure we have latest roles (bypass cache)
            try {
              const updatedRoles = await getAllRoles(false);
              setRoles(updatedRoles);
            } catch (err) {
              console.error('Failed to reload roles:', err);
            }
            setShowCreateModal(false);
            setError(null);
            setFormData({
              mobileNumber: '',
              password: '',
              profileData: { firstName: '', lastName: '', email: '' },
              roleId: '',
            });
            setCreateNewRole(false);
            setNewRoleName('');
            setNewRoleDescription('');
            setSelectedPermissions([]);
          }}
          title={t('admin.createAdmin')}
          size="lg"
        >
          <div className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            <Input
              label={`${t('common.phone')} *`}
              type="text"
              value={formData.mobileNumber}
              onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
              placeholder={t('admin.phonePlaceholder')}
            />
            <Input
              label={`${t('auth.password')} *`}
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder={t('auth.passwordMinLength')}
            />
            <Input
              label={t('common.firstName')}
              type="text"
              value={formData.profileData?.firstName || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  profileData: { ...formData.profileData, firstName: e.target.value },
                })
              }
              placeholder={t('common.firstNamePlaceholder')}
            />
            <Input
              label={t('common.lastName')}
              type="text"
              value={formData.profileData?.lastName || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  profileData: { ...formData.profileData, lastName: e.target.value },
                })
              }
              placeholder={t('common.lastNamePlaceholder')}
            />
            <Input
              label={t('common.email')}
              type="email"
              value={formData.profileData?.email || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  profileData: { ...formData.profileData, email: e.target.value },
                })
              }
              placeholder={t('common.emailPlaceholder')}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.roles')} *</label>
              <div className="space-y-3">
                <Radio
                  checked={!createNewRole}
                  onChange={() => setCreateNewRole(false)}
                  label={t('admin.useExistingRole')}
                  className="items-center"
                />
                {!createNewRole && (
                  <Select
                    value={formData.roleId}
                    onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                    options={[
                      { value: '', label: t('admin.selectRole') },
                      ...roles
                        .filter((role) => role.name !== 'super_admin')
                        .map((role) => ({
                          value: role.id,
                          label: role.name,
                        })),
                    ]}
                  />
                )}
                <Radio
                  checked={createNewRole}
                  onChange={() => setCreateNewRole(true)}
                  label={t('admin.createNewRole')}
                  className="items-center"
                />
                {createNewRole && (
                  <div className="space-y-3 pl-6 border-l-2 border-indigo-200">
                    <Input
                      label={`${t('admin.roleName')} *`}
                      type="text"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      placeholder={t('admin.roleNamePlaceholder')}
                    />
                    <Input
                      label={t('common.description')}
                      type="textarea"
                      value={newRoleDescription}
                      onChange={(e) => setNewRoleDescription(e.target.value)}
                      rows={2}
                      placeholder={t('admin.roleDescriptionPlaceholder')}
                    />
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('admin.permissions')} *
                        </label>
                        <div className="space-y-3 border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                          {Object.entries(groupedPermissions).map(([module, modulePerms]) => {
                            const modulePermIds = modulePerms.map((p) => p.id);
                            const allSelected = modulePermIds.every((id) =>
                              selectedPermissions.includes(id),
                            );
                            const someSelected = modulePermIds.some((id) =>
                              selectedPermissions.includes(id),
                            );

                            return (
                              <div key={module} className="border-b border-gray-200 pb-3 last:border-0">
                                <Checkbox
                                  checked={allSelected}
                                  indeterminate={someSelected && !allSelected}
                                  onChange={() => handleModuleToggle(module)}
                                  label={t(`admin.module.${module}`) || module.replace('_', ' ')}
                                  className="mb-2"
                                />
                                <div className="ml-6 grid grid-cols-2 gap-2">
                                  {modulePerms.map((perm) => {
                                    const action = perm.key.split('.')[1];
                                    return (
                                      <Checkbox
                                        key={perm.id}
                                        checked={selectedPermissions.includes(perm.id)}
                                        onChange={() => handlePermissionToggle(perm.id)}
                                        label={t(`admin.action.${action}`) || action}
                                        className="text-sm"
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-2 text-sm text-gray-600">
                          {selectedPermissions.length === 1
                            ? t('admin.selectedPermissions', { count: selectedPermissions.length })
                            : t('admin.selectedPermissionsPlural', { count: selectedPermissions.length })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="primary"
                onClick={handleCreate}
                className="flex-1"
                icon={<PlusIcon className="w-4 h-4" />}
              >
                {t('common.create')}
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  // Reload roles when closing modal to ensure we have latest roles
                  try {
                    const updatedRoles = await getAllRoles();
                    setRoles(updatedRoles);
                  } catch (err) {
                    console.error('Failed to reload roles:', err);
                  }
                  setShowCreateModal(false);
                  setError(null);
                  setFormData({
                    mobileNumber: '',
                    password: '',
                    profileData: { firstName: '', lastName: '', email: '' },
                    roleId: '',
                  });
                  setCreateNewRole(false);
                  setNewRoleName('');
                  setNewRoleDescription('');
                  setSelectedPermissions([]);
                }}
                className="flex-1"
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedAdmin && (
        <Modal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setError(null);
            setSelectedAdmin(null);
          }}
          title={`${t('common.edit')} ${t('admin.adminUsers')}`}
          size="lg"
        >
          <div className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            <Input
              label={t('common.firstName')}
              type="text"
              value={editFormData.profileData.firstName}
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  profileData: { ...editFormData.profileData, firstName: e.target.value },
                })
              }
              placeholder={t('common.firstNamePlaceholder')}
            />
            <Input
              label={t('common.lastName')}
              type="text"
              value={editFormData.profileData.lastName}
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  profileData: { ...editFormData.profileData, lastName: e.target.value },
                })
              }
              placeholder={t('common.lastNamePlaceholder')}
            />
            <Input
              label={t('common.email')}
              type="email"
              value={editFormData.profileData.email}
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  profileData: { ...editFormData.profileData, email: e.target.value },
                })
              }
              placeholder={t('common.emailPlaceholder')}
            />
            <Input
              label={`${t('auth.password')} (${t('common.optional')})`}
              type="password"
              value={editFormData.password}
              onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
              placeholder={t('admin.leaveEmptyToKeepPassword')}
            />
            <Checkbox
              checked={editFormData.isActive}
              onChange={(e) => setEditFormData({ ...editFormData, isActive: e.target.checked })}
              label={t('admin.active')}
              className="items-center"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.roles')}{isSuperAdmin ? '' : ' *'}</label>
              <div className="space-y-3">
                <Radio
                  checked={!editCreateNewRole}
                  onChange={() => setEditCreateNewRole(false)}
                  label={t('admin.useExistingRole')}
                  className="items-center"
                />
                {!editCreateNewRole && (
                  <Select
                    value={editFormData.roleId}
                    onChange={(e) => setEditFormData({ ...editFormData, roleId: e.target.value })}
                    options={[
                      { 
                        value: '', 
                        label: selectedAdmin?.role 
                          ? t('admin.removeRole') 
                          : t('admin.selectRole') 
                      },
                      ...roles
                        .filter((role) => {
                          // Super admin can see all roles when editing super admin users
                          if (isSuperAdmin && selectedAdmin?.role?.name === 'super_admin') {
                            return true;
                          }
                          // Regular admins cannot assign super_admin role
                          return role.name !== 'super_admin';
                        })
                        .map((role) => ({
                          value: role.id,
                          label: role.name,
                        })),
                    ]}
                  />
                )}
                <Radio
                  checked={editCreateNewRole}
                  onChange={() => setEditCreateNewRole(true)}
                  label={t('admin.createNewRole')}
                  className="items-center"
                />
                {editCreateNewRole && (
                  <div className="space-y-3 pl-6 border-l-2 border-indigo-200">
                    <Input
                      label={`${t('admin.roleName')} *`}
                      type="text"
                      value={editNewRoleName}
                      onChange={(e) => setEditNewRoleName(e.target.value)}
                      placeholder={t('admin.roleNamePlaceholder')}
                    />
                    <Input
                      label={t('common.description')}
                      type="textarea"
                      value={editNewRoleDescription}
                      onChange={(e) => setEditNewRoleDescription(e.target.value)}
                      rows={2}
                      placeholder={t('admin.roleDescriptionPlaceholder')}
                    />
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('admin.permissions')} *
                        </label>
                        <div className="space-y-3 border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                          {Object.entries(groupedPermissions).map(([module, modulePerms]) => {
                            const modulePermIds = modulePerms.map((p) => p.id);
                            const allSelected = modulePermIds.every((id) =>
                              editSelectedPermissions.includes(id),
                            );
                            const someSelected = modulePermIds.some((id) =>
                              editSelectedPermissions.includes(id),
                            );

                            return (
                              <div key={module} className="border-b border-gray-200 pb-3 last:border-0">
                                <Checkbox
                                  checked={allSelected}
                                  indeterminate={someSelected && !allSelected}
                                  onChange={() => {
                                    if (allSelected) {
                                      setEditSelectedPermissions(
                                        editSelectedPermissions.filter((id) => !modulePermIds.includes(id)),
                                      );
                                    } else {
                                      setEditSelectedPermissions([
                                        ...editSelectedPermissions,
                                        ...modulePermIds.filter((id) => !editSelectedPermissions.includes(id)),
                                      ]);
                                    }
                                  }}
                                  label={t(`admin.module.${module}`) || module.replace('_', ' ')}
                                  className="mb-2"
                                />
                                <div className="ml-6 grid grid-cols-2 gap-2">
                                  {modulePerms.map((perm) => {
                                    const action = perm.key.split('.')[1];
                                    return (
                                      <Checkbox
                                        key={perm.id}
                                        checked={editSelectedPermissions.includes(perm.id)}
                                        onChange={() => {
                                          if (editSelectedPermissions.includes(perm.id)) {
                                            setEditSelectedPermissions(
                                              editSelectedPermissions.filter((id) => id !== perm.id),
                                            );
                                          } else {
                                            setEditSelectedPermissions([...editSelectedPermissions, perm.id]);
                                          }
                                        }}
                                        label={t(`admin.action.${action}`) || action}
                                        className="text-sm"
                                      />
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-2 text-sm text-gray-600">
                          {editSelectedPermissions.length === 1
                            ? t('admin.selectedPermissions', { count: editSelectedPermissions.length })
                            : t('admin.selectedPermissionsPlural', { count: editSelectedPermissions.length })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="primary"
                onClick={handleUpdate}
                className="flex-1"
                icon={<SaveIcon className="w-4 h-4" />}
              >
                {t('common.update')}
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  // Reload roles when closing modal to ensure we have latest roles (bypass cache)
                  try {
                    const updatedRoles = await getAllRoles(false);
                    setRoles(updatedRoles);
                  } catch (err) {
                    console.error('Failed to reload roles:', err);
                  }
                  setShowEditModal(false);
                  setError(null);
                  setSelectedAdmin(null);
                }}
                className="flex-1"
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && selectedAdmin && (
        <ConfirmModal
          isOpen={deleteModal.isOpen}
          onClose={() => {
            deleteModal.close();
            setError(null);
            setSelectedAdmin(null);
          }}
          onConfirm={handleDelete}
          type="delete"
          title={`${t('common.delete')} ${t('admin.adminUsers')}`}
          message={t('admin.confirmDeleteAdmin', {
            name: selectedAdmin.profileData?.firstName
              ? `${selectedAdmin.profileData.firstName} ${selectedAdmin.profileData.lastName || ''}`.trim()
              : selectedAdmin.mobileNumber,
          })}
          confirmText={t('common.delete')}
          cancelText={t('common.cancel')}
        />
      )}
    </div>
  );
}
