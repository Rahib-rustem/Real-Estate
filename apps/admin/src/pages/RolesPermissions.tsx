import { useState, useEffect, useMemo } from 'react';
import {
  getAllRoles,
  getAllPermissions,
  createRole,
  updateRolePermissions,
  createPermissions,
  invalidateCache,
  Role,
  Permission,
  CreateRoleDto,
} from '../lib/api';
import { getApiErrorMessage } from '../utils/apiError';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Card, Input, Skeleton, Modal, Checkbox, Alert, EditIcon, PlusIcon, SaveIcon } from '../components';
import { getAllSystemPermissions } from '../utils/permissions';

export function RolesPermissions() {
  const { t } = useI18n();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<CreateRoleDto>({
    name: '',
    description: '',
    permissionIds: [],
  });
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  // Merge sidebar permissions with database permissions
  // This ensures all permissions defined in sidebar are available, even if not in DB yet
  const allSystemPermissions = useMemo(() => {
    return getAllSystemPermissions(permissions);
  }, [permissions]);

  // Group permissions by module (using all system permissions, not just DB ones)
  const groupedPermissions = useMemo(() => {
    return allSystemPermissions.reduce((acc, perm) => {
      const [module] = perm.key.split('.');
      if (!acc[module]) {
        acc[module] = [];
      }
      acc[module].push(perm);
      return acc;
    }, {} as Record<string, typeof allSystemPermissions>);
  }, [allSystemPermissions]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      // Invalidate roles cache before loading to ensure fresh data
      invalidateCache('/admin/roles');
      const [rolesData, permissionsData] = await Promise.all([
        getAllRoles(false), // Use non-cached version to get fresh data
        getAllPermissions(),
      ]);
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

  function handlePermissionToggle(permissionKey: string) {
    // Find the permission by key (works for both DB and virtual permissions)
    const perm = allSystemPermissions.find(p => p.key === permissionKey);
    if (!perm) return;

    const permissionId = perm.id;
    const isSelected = formData.permissionIds.includes(permissionId);
    if (isSelected) {
      setFormData({
        ...formData,
        permissionIds: formData.permissionIds.filter((id) => id !== permissionId),
      });
    } else {
      setFormData({
        ...formData,
        permissionIds: [...formData.permissionIds, permissionId],
      });
    }
  }

  function handleModuleToggle(module: string) {
    const modulePerms = groupedPermissions[module] || [];
    const modulePermIds = modulePerms.map((p) => p.id);
    const allSelected = modulePermIds.every((id) => formData.permissionIds.includes(id));

    if (allSelected) {
      // Deselect all permissions in this module
      setFormData({
        ...formData,
        permissionIds: formData.permissionIds.filter((id) => !modulePermIds.includes(id)),
      });
    } else {
      // Select all permissions in this module
      const newIds = [...new Set([...formData.permissionIds, ...modulePermIds])];
      setFormData({
        ...formData,
        permissionIds: newIds,
      });
    }
  }

  // Filter permission IDs to only include those that exist in database
  // Virtual permissions (not in DB) will be handled by backend when creating role
  function getDbPermissionIds(permissionIds: string[]): string[] {
    return permissionIds
      .map(id => {
        // If it's a virtual ID, find the actual permission key
        if (id.startsWith('virtual-')) {
          const key = id.replace('virtual-', '');
          const dbPerm = permissions.find(p => p.key === key);
          return dbPerm?.id;
        }
        return id;
      })
      .filter((id): id is string => !!id && !id.startsWith('virtual-'));
  }

  async function handleCreate() {
    try {
      setError(null);
      if (!formData.name || formData.permissionIds.length === 0) {
        setError(t('errors.required'));
        return;
      }

      // Get permission keys for virtual permissions (not in DB yet)
      const virtualPermissionKeys = formData.permissionIds
        .filter(id => id.startsWith('virtual-'))
        .map(id => id.replace('virtual-', ''));

      // Automatically create missing permissions
      if (virtualPermissionKeys.length > 0) {
        try {
          showToast('Creating missing permissions...', 'info');
          const createdPermissions = await createPermissions(virtualPermissionKeys);
          
          // Invalidate permissions cache and reload permissions to get the newly created ones
          invalidateCache('/admin/permissions');
          const updatedPermissions = await getAllPermissions();
          setPermissions(updatedPermissions);
          
          // Small delay to ensure permissions are fully saved
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (permErr: any) {
          const permErrorMessage = getApiErrorMessage(permErr, 'Failed to create permissions');
          console.error('Failed to create permissions:', permErr);
          setError(permErrorMessage);
          showToast(permErrorMessage, 'error');
          return; // Don't continue if permission creation fails
        }
      }

      // Filter to only DB permission IDs (now includes newly created ones)
      const dbPermissionIds = getDbPermissionIds(formData.permissionIds);

      // Check if we have any valid DB permissions to send
      if (dbPermissionIds.length === 0) {
        setError('No valid permissions available. Please select at least one permission.');
        return;
      }

      // Check if role name already exists
      const existingRole = roles.find(r => r.name.toLowerCase() === formData.name.toLowerCase());
      if (existingRole) {
        setError(t('admin.roleNameExists', { name: formData.name }) || `Role "${formData.name}" already exists.`);
        return;
      }

      const newRole = await createRole({
        ...formData,
        permissionIds: dbPermissionIds,
      });
      
      // Invalidate cache and reload data BEFORE closing modal so new role appears
      invalidateCache('/admin/roles');
      await loadData();
      
      // Small delay to ensure UI updates
      await new Promise(resolve => setTimeout(resolve, 100));
      
      setShowCreateModal(false);
      setFormData({ name: '', description: '', permissionIds: [] });
      showToast(t('success.created'), 'success');
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  function handleEdit(role: Role) {
    setError(null); // Clear any previous errors when opening edit modal
    setSelectedRole(role);
    // Map role permissions to system permission IDs (handles both DB and virtual permissions)
    const permissionIds = role.permissions.map((p) => {
      // Find the permission in our system permissions
      const systemPerm = allSystemPermissions.find(sp => sp.key === p.key);
      return systemPerm?.id || p.id; // Use system ID if found, otherwise use DB ID
    });
    
    setFormData({
      name: role.name,
      description: role.description || '',
      permissionIds,
    });
    setShowEditModal(true);
  }

  async function handleUpdate() {
    if (!selectedRole) return;

    try {
      setError(null);
      if (formData.permissionIds.length === 0) {
        setError(t('errors.required'));
        return;
      }

      // Get permission keys for virtual permissions (not in DB yet)
      const virtualPermissionKeys = formData.permissionIds
        .filter(id => id.startsWith('virtual-'))
        .map(id => id.replace('virtual-', ''));

      // Automatically create missing permissions
      if (virtualPermissionKeys.length > 0) {
        try {
          showToast('Creating missing permissions...', 'info');
          const createdPermissions = await createPermissions(virtualPermissionKeys);
          
          // Reload permissions to get the newly created ones
          const updatedPermissions = await getAllPermissions();
          setPermissions(updatedPermissions);
          
          showToast(
            `Successfully created ${createdPermissions.length} permission(s): ${virtualPermissionKeys.join(', ')}`,
            'success'
          );
        } catch (permErr: any) {
          console.error('Failed to create permissions:', permErr);
          // Continue anyway - we'll use existing permissions
        }
      }

      // Filter to only DB permission IDs (now includes newly created ones)
      const dbPermissionIds = getDbPermissionIds(formData.permissionIds);

      // Check if we have any valid DB permissions to send
      if (dbPermissionIds.length === 0) {
        setError('No valid permissions available. Please select at least one permission.');
        return;
      }

      await updateRolePermissions(selectedRole.id, dbPermissionIds);
      
      // Invalidate cache and reload data BEFORE closing modal
      invalidateCache('/admin/roles');
      await loadData();
      
      setShowEditModal(false);
      setSelectedRole(null);
      setFormData({ name: '', description: '', permissionIds: [] });
      showToast(t('success.updated'), 'success');
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title={`${t('admin.roles')} & ${t('admin.permissions')}`} description={t('admin.manageRolesPermissions')} />
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" width="100%" height={120} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={`${t('admin.roles')} & ${t('admin.permissions')}`}
        description={t('admin.manageRolesPermissions')}
        action={{
          label: `+ ${t('admin.createRole')}`,
          onClick: () => {
            setError(null); // Clear any previous errors when opening modal
            setShowCreateModal(true);
          },
          variant: 'primary',
          icon: <PlusIcon className="w-5 h-5" />,
        }}
      />

      {error && <Alert variant="error">{error}</Alert>}

      {/* Roles List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {roles.map((role) => (
          <Card key={role.id} padding="md">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{role.name}</h3>
                {role.description && (
                  <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                )}
              </div>
              {role.name !== 'super_admin' && (
                <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => handleEdit(role)}>
                  {t('common.edit')}
                </Button>
              )}
            </div>
            <div className="mt-4">
              <div className="text-sm text-gray-700 mb-2">
                <strong>{role.permissions?.length || 0}</strong> {t('admin.permissions')}
              </div>
              <div className="flex flex-wrap gap-2">
                {role.permissions?.slice(0, 5).map((perm) => (
                  <span
                    key={perm.id}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                  >
                    {perm.key}
                  </span>
                ))}
                {(role.permissions?.length || 0) > 5 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                    {t('admin.morePermissions', { count: (role.permissions?.length || 0) - 5 })}
                  </span>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <Modal
          isOpen={showCreateModal || showEditModal}
          onClose={() => {
            setShowCreateModal(false);
            setShowEditModal(false);
            setSelectedRole(null);
            setFormData({ name: '', description: '', permissionIds: [] });
            setError(null);
          }}
          title={showEditModal ? t('admin.updateRole') : t('admin.createRole')}
          size="lg"
        >
          <div className="space-y-4">
            {/* Error Alert - Always visible at top, before form fields */}
            {error && (
              <Alert variant="error" className="mb-2">
                {error}
              </Alert>
            )}
            
            <Input
              label={`${t('admin.roleName')} *`}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={showEditModal && selectedRole?.name === 'super_admin'}
              placeholder={t('admin.roleNamePlaceholder')}
              error={error && !formData.name ? t('errors.required') : undefined}
            />
            <Input
              label={t('common.description')}
              type="textarea"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder={t('admin.roleDescriptionPlaceholder')}
            />

              {/* Permissions Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  {t('admin.permissions')} *
                </label>
                <div className="space-y-4 border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                  {Object.entries(groupedPermissions).map(([module, modulePerms]) => {
                    const modulePermIds = modulePerms.map((p) => p.id);
                    const allSelected = modulePermIds.every((id) =>
                      formData.permissionIds.includes(id),
                    );
                    const someSelected = modulePermIds.some((id) =>
                      formData.permissionIds.includes(id),
                    );

                    return (
                      <div key={module} className="border-b border-gray-200 pb-4 last:border-0">
                        <div className="mb-2">
                          <Checkbox
                            checked={allSelected}
                            indeterminate={someSelected && !allSelected}
                            onChange={() => handleModuleToggle(module)}
                            label={module.replace('_', ' ')}
                            className="capitalize"
                          />
                        </div>
                        <div className="ml-6 space-y-2">
                          {modulePerms.map((perm) => {
                            const action = perm.key.split('.')[1];
                            const existsInDb = 'existsInDb' in perm ? perm.existsInDb : true;
                            return (
                              <div key={perm.id} className="flex items-center gap-2">
                                <Checkbox
                                  checked={formData.permissionIds.includes(perm.id)}
                                  onChange={() => handlePermissionToggle(perm.key)}
                                  label={
                                    <span className="text-sm text-gray-700 capitalize">
                                      {action}
                                      {perm.description && (
                                        <span className="ml-2 text-xs text-gray-500">
                                          ({perm.description})
                                        </span>
                                      )}
                                    </span>
                                  }
                                  className="p-2 rounded hover:bg-gray-50 flex-1"
                                />
                                {!existsInDb && (
                                  <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded" title="This permission is not in database yet">
                                    New
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 text-sm text-gray-600">
                  {formData.permissionIds.length === 1
                    ? t('admin.selectedPermissions', { count: formData.permissionIds.length })
                    : t('admin.selectedPermissionsPlural', { count: formData.permissionIds.length })}
                </div>
              </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="primary"
                onClick={showEditModal ? handleUpdate : handleCreate}
                className="flex-1"
                icon={<SaveIcon className="w-4 h-4" />}
              >
                {showEditModal ? t('common.update') : t('common.create')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setSelectedRole(null);
                  setFormData({ name: '', description: '', permissionIds: [] });
                  setError(null);
                }}
                className="flex-1"
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}