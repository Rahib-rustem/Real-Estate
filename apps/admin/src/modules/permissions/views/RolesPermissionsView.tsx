import { useState, useEffect, useMemo } from 'react';
import {
  getAllRoles,
  getAllPermissions,
  createRole,
  updateRolePermissions,
  createPermissions,
  deleteRole,
  invalidateCache,
  Role,
  Permission,
  CreateRoleDto,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Button, Card, Input, Skeleton, Modal, Checkbox, Alert, EditIcon, DeleteIcon, PlusIcon, SaveIcon, ConfirmModal } from '../../../shared/components';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { getAllSystemPermissions } from '../../../shared/utils/permissions';
import { translatePermission } from '../../../shared/utils/translatePermission';

/**
 * Convert snake_case or kebab-case module name to translation key
 * e.g., "cms" -> "moduleCMS", "residential_complexes" -> "moduleResidentialComplexes"
 */
function getModuleTranslationKey(module: string): string {
  // Handle common acronyms that should stay uppercase
  const acronyms: Record<string, string> = {
    'cms': 'CMS',
  };
  
  // Check if entire module is an acronym
  if (acronyms[module.toLowerCase()]) {
    return `admin.module${acronyms[module.toLowerCase()]}`;
  }
  
  // Convert snake_case/kebab-case to PascalCase
  const pascalCase = module
    .split(/[_-]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
  return `admin.module${pascalCase}`;
}

/**
 * Translate module name to human-readable text
 */
function translateModuleName(module: string, t: (key: string) => string, translations?: any): string {
  const translationKey = getModuleTranslationKey(module);
  const translated = t(translationKey);
  
  // If translation key not found, fallback to formatted module name
  if (translated === translationKey) {
    return module.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
  
  return translated;
}

export function RolesPermissionsView() {
  const { t, translations } = useI18n();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const deleteModal = useConfirmModal();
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
  // Exclude 'settings' and 'roles' modules as they are super admin only
  const groupedPermissions = useMemo(() => {
    return allSystemPermissions.reduce((acc, perm) => {
      const [module] = perm.key.split('.');
      // Skip settings and roles modules (super admin only)
      if (module === 'settings' || module === 'roles') {
        return acc;
      }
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
        getAllRoles(false, 'super_admin'), // Use non-cached version to get fresh data, sort super_admin first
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
          await createPermissions(virtualPermissionKeys);
          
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

      await createRole({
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
          
          if (createdPermissions.length > 0) {
            showToast(
              `Successfully created ${createdPermissions.length} permission(s): ${virtualPermissionKeys.join(', ')}`,
              'success'
            );
          }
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

  function handleDeleteClick(role: Role) {
    setRoleToDelete(role);
    setError(null);
    deleteModal.open();
  }

  async function handleDelete() {
    if (!roleToDelete) return;

    try {
      setError(null);
      await deleteRole(roleToDelete.id);
      deleteModal.close();
      setRoleToDelete(null);
      showToast(t('success.deleted'), 'success');
      await loadData();
    } catch (err: any) {
      let errorMessage = getApiErrorMessage(err, t('errors.generic'));
      
      // Translate the "Cannot delete role" error message
      const cannotDeletePattern = /Cannot delete role "([^"]+)" because it is assigned to (\d+) admin user\(s\)\. Please reassign or remove these users first\./;
      const match = errorMessage.match(cannotDeletePattern);
      if (match) {
        const [, roleName, count] = match;
        errorMessage = t('admin.cannotDeleteRoleAssigned', { roleName, count: parseInt(count, 10) });
      }
      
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
          <Card key={role.id} padding="md" className="flex flex-col">
            {/* Title and Description at Top */}
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {role.name === 'super_admin' ? t('admin.superAdmin') : role.name}
              </h3>
              {role.description && (
                <p className="text-sm text-gray-600 mt-1">{role.description}</p>
              )}
            </div>
            
            {/* Permissions Info in Middle */}
            <div className="mt-4 flex-grow">
              <div className="text-sm text-gray-700 mb-2">
                <strong>{role.permissions?.length || 0}</strong> {t('admin.permissions')}
              </div>
              <div className="flex flex-wrap gap-2">
                {role.permissions?.slice(0, 5).map((perm) => (
                  <span
                    key={perm.id}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                    title={perm.key}
                  >
                    {translatePermission(perm.key, t, translations)}
                  </span>
                ))}
                {(role.permissions?.length || 0) > 5 && (
                  <div className="relative group">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded cursor-help">
                      {t('admin.morePermissions', { count: (role.permissions?.length || 0) - 5 })}
                    </span>
                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-50">
                      <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 shadow-lg max-w-xs min-w-[200px]">
                        <div className="font-semibold mb-2 pb-2 border-b border-gray-700">
                          {t('admin.permissions')}:
                        </div>
                        <div className="max-h-64 overflow-y-auto space-y-1">
                          {role.permissions?.slice(5).map((perm) => (
                            <div key={perm.id} className="text-gray-200">
                              {translatePermission(perm.key, t, translations)}
                            </div>
                          ))}
                        </div>
                        <div className="absolute top-full left-4 -mt-1">
                          <div className="w-2 h-2 bg-gray-900 transform rotate-45"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Edit and Delete Buttons at Bottom */}
            {role.name !== 'super_admin' && (
              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => handleEdit(role)} className="flex-1 whitespace-nowrap">
                  {t('common.edit')}
                </Button>
                <Button variant="ghost" size="sm" icon={<DeleteIcon className="w-4 h-4" />} onClick={() => handleDeleteClick(role)} className="flex-1 whitespace-nowrap">
                  {t('common.delete')}
                </Button>
              </div>
            )}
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
                            label={translateModuleName(module, t, translations)}
                          />
                        </div>
                        <div className="ml-6 space-y-2">
                          {modulePerms.map((perm) => {
                            const existsInDb = 'existsInDb' in perm ? perm.existsInDb : true;
                            const translatedPermission = translatePermission(perm.key, t, translations);
                            return (
                              <div key={perm.id} className="flex items-center gap-2">
                                <Checkbox
                                  checked={formData.permissionIds.includes(perm.id)}
                                  onChange={() => handlePermissionToggle(perm.key)}
                                  label={
                                    <span className="text-sm text-gray-700">
                                      {translatedPermission}
                                    </span>
                                  }
                                  className="p-2 rounded hover:bg-gray-50 flex-1"
                                />
                                {!existsInDb && (
                                  <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded" title={t('admin.newPermission') || "This permission is not in database yet"}>
                                    {t('admin.new')}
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

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && roleToDelete && (
        <ConfirmModal
          isOpen={deleteModal.isOpen}
          onClose={() => {
            deleteModal.close();
            setError(null);
            setRoleToDelete(null);
          }}
          onConfirm={handleDelete}
          type="delete"
          title={`${t('common.delete')} ${t('admin.roles')}: ${roleToDelete.name}`}
          message={t('admin.confirmDeleteRole', {
            name: roleToDelete.name,
          }) || `Are you sure you want to delete the role "${roleToDelete.name}"? This action cannot be undone.`}
          confirmText={t('common.delete')}
          cancelText={t('common.cancel')}
        />
      )}
    </div>
  );
}