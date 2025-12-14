import { useState, useEffect } from 'react';
import {
  getAllAdminUsersWithRoles,
  getAllRoles,
  getAllPermissions,
  createAdminUserWithRole,
  createRole,
  AdminUserWithRole,
  Role,
  Permission,
  CreateAdminUserWithRoleDto,
} from '../lib/api';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';

export function AdminUsers() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [adminUsers, setAdminUsers] = useState<AdminUserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUserWithRole | null>(null);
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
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

      let roleId = formData.roleId;

      // If creating new role, create it first
      if (createNewRole) {
        if (!newRoleName || selectedPermissions.length === 0) {
          setError(t('errors.required'));
          return;
        }
        const newRole = await createRole({
          name: newRoleName,
          description: newRoleDescription,
          permissionIds: selectedPermissions,
        });
        roleId = newRole.id;
      }

      if (!roleId) {
        setError(t('errors.required'));
        return;
      }

      await createAdminUserWithRole({
        ...formData,
        roleId,
      });
      setShowCreateModal(false);
      const userName = formData.profileData?.firstName || formData.mobileNumber;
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
      showToast(t('success.created'), 'success');
      await loadData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  function handleEdit(admin: AdminUserWithRole) {
    setSelectedAdmin(admin);
    setShowEditModal(true);
  }

  async function handleUpdateRole(adminUserId: string, roleId: string) {
    try {
      setError(null);
      // This would require a separate endpoint to update admin user role
      // For now, we'll just show a message
      showToast(t('admin.roleUpdateNotImplemented'), 'info');
      setShowEditModal(false);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('admin.failedToUpdateRole');
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error(err);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent">
            {t('admin.adminUsers')}
          </h2>
          <p className="text-gray-600 mt-2 font-medium">{t('admin.manageAdminUsers')}</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-semibold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 hover:scale-105 active:scale-95 flex items-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>{t('admin.createAdmin')}</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg shadow-gray-200/50 overflow-hidden border border-gray-200/50">
        <table className="min-w-full divide-y divide-gray-200/50">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-50/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('admin.user')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('common.phone')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('admin.roles')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('admin.permissions')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('common.status')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('common.actions')}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {adminUsers.map((admin) => (
              <tr key={admin.id} className="hover:bg-blue-50/30 transition-colors duration-150">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {admin.profileData?.firstName && admin.profileData?.lastName
                      ? `${admin.profileData.firstName} ${admin.profileData.lastName}`
                      : admin.mobileNumber}
                  </div>
                  {admin.profileData?.email && (
                    <div className="text-sm text-gray-500">{admin.profileData.email}</div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {admin.mobileNumber}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {admin.role ? (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {admin.role.name}
                    </span>
                  ) : (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                      {t('admin.noRole')}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4">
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
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      admin.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {admin.isActive ? t('admin.active') : t('admin.inactive')}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button
                    onClick={() => handleEdit(admin)}
                    className="px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl font-medium transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow-md"
                  >
                    {t('common.edit')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-gray-200/50 animate-in zoom-in-95 duration-200">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-gray-200/50">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                {t('admin.createAdmin')}
              </h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('common.phone')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.mobileNumber}
                  onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder={t('admin.phonePlaceholder')}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('auth.password')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder={t('auth.passwordMinLength')}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.firstName')}</label>
                <input
                  type="text"
                  value={formData.profileData?.firstName || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      profileData: { ...formData.profileData, firstName: e.target.value },
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder={t('common.firstNamePlaceholder')}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.lastName')}</label>
                <input
                  type="text"
                  value={formData.profileData?.lastName || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      profileData: { ...formData.profileData, lastName: e.target.value },
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder={t('common.lastNamePlaceholder')}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.email')}</label>
                <input
                  type="email"
                  value={formData.profileData?.email || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      profileData: { ...formData.profileData, email: e.target.value },
                    })
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white/50 backdrop-blur-sm transition-all duration-200"
                  placeholder={t('common.emailPlaceholder')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.roles')} *</label>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={!createNewRole}
                      onChange={() => setCreateNewRole(false)}
                      className="mr-2"
                    />
                    <span>{t('admin.useExistingRole')}</span>
                  </label>
                  {!createNewRole && (
                    <select
                      value={formData.roleId}
                      onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">{t('admin.selectRole')}</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <label className="flex items-center">
                    <input
                      type="radio"
                      checked={createNewRole}
                      onChange={() => setCreateNewRole(true)}
                      className="mr-2"
                    />
                    <span>{t('admin.createNewRole')}</span>
                  </label>
                  {createNewRole && (
                    <div className="space-y-3 pl-6 border-l-2 border-blue-200">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {t('admin.roleName')} *
                        </label>
                        <input
                          type="text"
                          value={newRoleName}
                          onChange={(e) => setNewRoleName(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder={t('admin.roleNamePlaceholder')}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {t('common.description')}
                        </label>
                        <textarea
                          value={newRoleDescription}
                          onChange={(e) => setNewRoleDescription(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          rows={2}
                          placeholder={t('admin.roleDescriptionPlaceholder')}
                        />
                      </div>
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
                                <label className="flex items-center cursor-pointer mb-2">
                                  <input
                                    type="checkbox"
                                    checked={allSelected}
                                    ref={(input) => {
                                      if (input) input.indeterminate = someSelected && !allSelected;
                                    }}
                                    onChange={() => handleModuleToggle(module)}
                                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                  />
                                  <span className="font-semibold text-gray-900">
                                    {t(`admin.module.${module}`) || module.replace('_', ' ')}
                                  </span>
                                </label>
                                <div className="ml-6 grid grid-cols-2 gap-2">
                                  {modulePerms.map((perm) => {
                                    const action = perm.key.split('.')[1];
                                    return (
                                      <label
                                        key={perm.id}
                                        className="flex items-center cursor-pointer text-sm"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={selectedPermissions.includes(perm.id)}
                                          onChange={() => handlePermissionToggle(perm.id)}
                                          className="mr-2 h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                        />
                                        <span className="text-gray-700">{t(`admin.action.${action}`) || action}</span>
                                      </label>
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
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={handleCreate}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                {t('common.create')}
              </button>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setError(null);
                }}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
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

