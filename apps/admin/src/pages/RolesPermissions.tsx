import { useState, useEffect } from 'react';
import {
  getAllRoles,
  getAllPermissions,
  createRole,
  updateRolePermissions,
  Role,
  Permission,
  CreateRoleDto,
} from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Card, Input, Skeleton, Modal, EditIcon, PlusIcon, SaveIcon } from '../components';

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
      const [rolesData, permissionsData] = await Promise.all([
        getAllRoles(),
        getAllPermissions(),
      ]);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handlePermissionToggle(permissionId: string) {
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

  async function handleCreate() {
    try {
      setError(null);
      if (!formData.name || formData.permissionIds.length === 0) {
        setError(t('errors.required'));
        return;
      }

      await createRole(formData);
      setShowCreateModal(false);
      setFormData({ name: '', description: '', permissionIds: [] });
      showToast(t('success.created'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  function handleEdit(role: Role) {
    setSelectedRole(role);
    setFormData({
      name: role.name,
      description: role.description || '',
      permissionIds: role.permissions.map((p) => p.id),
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

      await updateRolePermissions(selectedRole.id, formData.permissionIds);
      setShowEditModal(false);
      setSelectedRole(null);
      setFormData({ name: '', description: '', permissionIds: [] });
      showToast(t('success.updated'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
          onClick: () => setShowCreateModal(true),
          variant: 'primary',
          icon: <PlusIcon className="w-5 h-5" />,
        }}
      />

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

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
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg">
                <span className="font-medium">{error}</span>
              </div>
            )}
            <Input
              label={`${t('admin.roleName')} *`}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={showEditModal && selectedRole?.name === 'super_admin'}
              placeholder={t('admin.roleNamePlaceholder')}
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
                <div className="space-y-4 border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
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
                        <div className="flex items-center justify-between mb-2">
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allSelected}
                              ref={(input) => {
                                if (input) input.indeterminate = someSelected && !allSelected;
                              }}
                              onChange={() => handleModuleToggle(module)}
                              className="mr-2 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                            />
                            <span className="font-semibold text-gray-900 capitalize">
                              {module.replace('_', ' ')}
                            </span>
                          </label>
                        </div>
                        <div className="ml-6 space-y-2">
                          {modulePerms.map((perm) => {
                            const action = perm.key.split('.')[1];
                            return (
                              <label
                                key={perm.id}
                                className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded"
                              >
                                <input
                                  type="checkbox"
                                  checked={formData.permissionIds.includes(perm.id)}
                                  onChange={() => handlePermissionToggle(perm.id)}
                                  className="mr-2 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                />
                                <span className="text-sm text-gray-700 capitalize">
                                  {action}
                                </span>
                                {perm.description && (
                                  <span className="ml-2 text-xs text-gray-500">
                                    ({perm.description})
                                  </span>
                                )}
                              </label>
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

