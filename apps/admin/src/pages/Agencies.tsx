import { useState, useEffect } from 'react';
import {
  getAgencies,
  createAgency,
  updateAgency,
  deleteAgency,
  getAgencyMembers,
  addAgencyMember,
  removeAgencyMember,
  getAvailableAgents,
  searchAgent,
  sendJoinRequest,
  getAgencyPendingRequests,
  CreateAgencyDto,
  UpdateAgencyDto,
} from '../lib/api';
import { Agency, User } from '@apartments/shared';
import { usePermissions } from '../hooks/usePermissions';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Badge, Card, CardHeader, CardTitle, CardContent, ConfirmModal, EmptyState, Skeleton, EditIcon, DeleteIcon, ViewIcon, PlusIcon } from '../components';

export function Agencies() {
  const { t } = useI18n();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [availableAgents, setAvailableAgents] = useState<User[]>([]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);

  useEffect(() => {
    loadAgencies();
  }, []);

  async function loadAgencies() {
    try {
      setLoading(true);
      setError(null);
      const data = await getAgencies(true);
      setAgencies(data);
    } catch (err: any) {
      setError(err.response?.data?.message || t('errors.generic'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(data: CreateAgencyDto) {
    try {
      await createAgency(data);
      setShowCreateModal(false);
      showToast(t('success.created'), 'success');
      await loadAgencies();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function handleUpdate(id: string, data: UpdateAgencyDto) {
    try {
      await updateAgency(id, data);
      setEditingAgency(null);
      showToast(t('success.updated'), 'success');
      await loadAgencies();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAgencyId, setDeletingAgencyId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeletingAgencyId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingAgencyId) return;

    try {
      await deleteAgency(deletingAgencyId);
      showToast(t('success.deleted'), 'success');
      setShowDeleteModal(false);
      setDeletingAgencyId(null);
      await loadAgencies();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function loadAgencyMembers(agencyId: string) {
    try {
      const data = await getAgencyMembers(agencyId);
      setMembers(data);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function loadAvailableAgents() {
    try {
      const data = await getAvailableAgents();
      setAvailableAgents(data);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function handleViewMembers(agency: Agency) {
    setSelectedAgency(agency);
    await loadAgencyMembers(agency.id);
    await loadPendingRequests(agency.id);
    setShowMembersModal(true);
  }

  async function loadPendingRequests(agencyId: string) {
    try {
      const data = await getAgencyPendingRequests(agencyId);
      setPendingRequests(data);
    } catch (err: any) {
      console.error('Failed to load pending requests:', err);
    }
  }

  async function handleAddMember(agencyId: string, customerId: string) {
    try {
      await addAgencyMember(agencyId, customerId);
      await loadAgencyMembers(agencyId);
      await loadAvailableAgents();
      showToast(t('success.created'), 'success');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function handleRemoveMember(agencyId: string, customerId: string) {
    if (!confirm(t('common.confirm'))) {
      return;
    }

    try {
      await removeAgencyMember(agencyId, customerId);
      showToast(t('success.deleted'), 'success');
      await loadAgencyMembers(agencyId);
      await loadAvailableAgents();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title={t('agencies.title')} description={t('agencies.description')} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <Skeleton variant="text" width="100%" height={20} className="mb-4" />
              <Skeleton variant="text" width="100%" height={16} className="mb-2" />
              <Skeleton variant="text" width="100%" height={16} />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('agencies.title')}
        description={t('agencies.description')}
        action={
          hasPermission('agencies.create')
            ? {
                label: t('agencies.createAgency'),
                onClick: () => setShowCreateModal(true),
                variant: 'primary',
                icon: (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                ),
              }
            : undefined
        }
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {agencies.length === 0 ? (
        <EmptyState
          icon={
            <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
          title={t('common.noData')}
          description={t('agencies.noAgenciesFound')}
          action={
            hasPermission('agencies.create') ? (
              <Button icon={<PlusIcon className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
                {t('agencies.createAgency')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agencies.map((agency) => (
            <Card 
              key={agency.id} 
              hover
              className="cursor-pointer"
              onClick={() => setViewingAgency(agency)}
            >
              {agency.bannerUrl && (
                <div className="h-32 bg-gray-200 -mx-6 -mt-6 mb-6">
                  <img src={agency.bannerUrl} alt={agency.name} className="w-full h-full object-cover" />
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    {agency.logoUrl ? (
                      <img src={agency.logoUrl} alt={agency.name} className="w-12 h-12 rounded-lg object-cover" />
                    ) : (
                      <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </div>
                    )}
                    <div>
                      <CardTitle>{agency.name}</CardTitle>
                      <Badge variant={agency.isActive ? 'success' : 'gray'} className="mt-1">
                        {agency.isActive ? t('admin.active') : t('admin.inactive')}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {agency.description && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{agency.description}</p>
                )}

                {agency.address && (
                  <div className="flex items-center text-sm text-gray-600 mb-4">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="truncate">{agency.address}</span>
                  </div>
                )}

                <div className="flex space-x-2 mt-4" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<ViewIcon className="w-4 h-4" />}
                    onClick={() => setViewingAgency(agency)}
                    className="flex-1"
                  >
                    {t('common.view')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleViewMembers(agency)}
                  >
                    {t('agencies.members')}
                  </Button>
                  {hasPermission('agencies.update') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<EditIcon className="w-4 h-4" />}
                      onClick={() => setEditingAgency(agency)}
                    >
                      {t('common.edit')}
                    </Button>
                  )}
                  {hasPermission('agencies.delete') && (
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<DeleteIcon className="w-4 h-4" />}
                      onClick={() => handleDelete(agency.id)}
                    >
                      {t('common.delete')}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingAgencyId(null);
        }}
        onConfirm={confirmDelete}
        type="delete"
        title={t('agencies.deleteAgency')}
        message={deletingAgencyId ? t('agencies.confirmDeleteAgency', { 
          name: agencies.find(a => a.id === deletingAgencyId)?.name || 'agency' 
        }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Agency Detail Modal */}
      {viewingAgency && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setViewingAgency(null)}>
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{viewingAgency.name}</h2>
              <button
                onClick={() => setViewingAgency(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              {/* Banner Image */}
              {viewingAgency.bannerUrl && (
                <div className="mb-6 rounded-lg overflow-hidden">
                  <img 
                    src={viewingAgency.bannerUrl} 
                    alt={viewingAgency.name} 
                    className="w-full h-64 object-cover"
                  />
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column - Logo and Basic Info */}
                <div className="md:col-span-1">
                  {viewingAgency.logoUrl ? (
                    <div className="mb-4">
                      <img 
                        src={viewingAgency.logoUrl} 
                        alt={viewingAgency.name} 
                        className="w-full max-w-48 h-48 object-contain bg-gray-50 rounded-lg p-4"
                      />
                    </div>
                  ) : (
                    <div className="w-full max-w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                      <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                  )}
                  
                  <div className="mb-4">
                    <span className={`inline-block px-3 py-1 text-sm rounded-full ${
                      viewingAgency.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {viewingAgency.isActive ? t('admin.activeListings') : t('admin.inactiveListings')}
                    </span>
                  </div>
                  
                  {viewingAgency.members && viewingAgency.members.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">{t('agencies.members')}:</p>
                      <p className="text-lg font-semibold text-gray-900">{viewingAgency.members.length}</p>
                    </div>
                  )}
                </div>
                
                {/* Right Column - Details */}
                <div className="md:col-span-2 space-y-4">
                  {viewingAgency.description && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</h3>
                      <p className="text-gray-600 whitespace-pre-wrap">{viewingAgency.description}</p>
                    </div>
                  )}
                  
                  {viewingAgency.address && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {t('common.address')}
                      </h3>
                      <p className="text-gray-600">{viewingAgency.address}</p>
                    </div>
                  )}
                  
                  {viewingAgency.workingHours && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Working Hours
                      </h3>
                      <p className="text-gray-600">{viewingAgency.workingHours}</p>
                    </div>
                  )}
                  
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center text-sm text-gray-500">
                      <span>Created: {new Date(viewingAgency.createdAt).toLocaleDateString()}</span>
                      {viewingAgency.updatedAt && (
                        <span className="ml-4">Updated: {new Date(viewingAgency.updatedAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => {
                        setViewingAgency(null);
                        handleViewMembers(viewingAgency);
                      }}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      {t('agencies.members')}
                    </button>
                    {hasPermission('agencies.update') && (
                      <button
                        onClick={() => {
                          setViewingAgency(null);
                          setEditingAgency(viewingAgency);
                        }}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        {t('common.edit')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || editingAgency) && (
        <AgencyFormModal
          agency={editingAgency}
          onClose={() => {
            setShowCreateModal(false);
            setEditingAgency(null);
          }}
          onSubmit={editingAgency
            ? (data) => handleUpdate(editingAgency.id, data)
            : handleCreate
          }
        />
      )}

      {/* Members Modal */}
      {showMembersModal && selectedAgency && (
        <MembersModal
          agency={selectedAgency}
          members={members}
          pendingRequests={pendingRequests}
          onClose={() => {
            setShowMembersModal(false);
            setSelectedAgency(null);
            setMembers([]);
            setPendingRequests([]);
          }}
          onSearchAgent={async (mobileNumber) => {
            return await searchAgent(mobileNumber);
          }}
          onSendJoinRequest={async (customerId, message) => {
            await sendJoinRequest(selectedAgency.id, customerId, message);
            await loadPendingRequests(selectedAgency.id);
          }}
          onRemoveMember={handleRemoveMember}
          onRefresh={async () => {
            await loadAgencyMembers(selectedAgency.id);
            await loadPendingRequests(selectedAgency.id);
          }}
        />
      )}
    </div>
  );
}

function AgencyFormModal({
  agency,
  onClose,
  onSubmit,
}: {
  agency: Agency | null;
  onClose: () => void;
  onSubmit: (data: CreateAgencyDto | UpdateAgencyDto) => Promise<void>;
}) {
  const { t } = useI18n();
  const [formData, setFormData] = useState<CreateAgencyDto & { isActive?: boolean }>({
    name: agency?.name || '',
    description: agency?.description || '',
    logoUrl: agency?.logoUrl || '',
    bannerUrl: agency?.bannerUrl || '',
    address: agency?.address || '',
    workingHours: agency?.workingHours || '',
    isActive: agency?.isActive ?? true,
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      // Error handling is done in parent
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            {agency ? t('agencies.editAgency') : t('agencies.createAgency')}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('agencies.agencyName')} *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('agencies.agencyName')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('agencies.agencyDescription')}</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('agencies.agencyDescription')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('agencies.agencyLogo')}</label>
              <input
                type="url"
                value={formData.logoUrl}
                onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.name')}</label>
              <input
                type="url"
                value={formData.bannerUrl}
                onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.address')}</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('common.address')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('common.name')}</label>
            <input
              type="text"
              value={formData.workingHours}
              onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('common.name')}
            />
          </div>

          {agency && (
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <span className="text-sm font-medium text-gray-700">{t('admin.activeListings')}</span>
              </label>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
            >
              {loading ? t('common.loading') : agency ? t('common.update') : t('common.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MembersModal({
  agency,
  members,
  pendingRequests,
  onClose,
  onSearchAgent,
  onSendJoinRequest,
  onRemoveMember,
  onRefresh,
}: {
  agency: Agency;
  members: any[];
  pendingRequests: any[];
  onClose: () => void;
  onSearchAgent: (mobileNumber: string) => Promise<User | null>;
  onSendJoinRequest: (customerId: string, message?: string) => Promise<void>;
  onRemoveMember: (agencyId: string, customerId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [searchMobile, setSearchMobile] = useState('');
  const [searchedAgent, setSearchedAgent] = useState<User | null>(null);
  const [searching, setSearching] = useState(false);
  const [showJoinRequestForm, setShowJoinRequestForm] = useState(false);
  const [joinRequestMessage, setJoinRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'pending'>('members');

  async function handleSearch() {
    if (!searchMobile.trim()) return;
    setSearching(true);
    try {
      const agent = await onSearchAgent(searchMobile);
      setSearchedAgent(agent);
      if (agent) {
        setShowJoinRequestForm(true);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
      setSearchedAgent(null);
    } finally {
      setSearching(false);
    }
  }

  async function handleSendJoinRequest() {
    if (!searchedAgent) return;
    setSendingRequest(true);
    try {
      await onSendJoinRequest(searchedAgent.id, joinRequestMessage || undefined);
      showToast(t('success.created'), 'success');
      setShowJoinRequestForm(false);
      setSearchedAgent(null);
      setSearchMobile('');
      setJoinRequestMessage('');
      await onRefresh();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    } finally {
      setSendingRequest(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{agency.name} - {t('agencies.members')}</h2>
              <p className="text-sm text-gray-600 mt-1">
                {activeTab === 'members' ? `${members.length} ${t('agencies.members')}` : `${pendingRequests.length} ${t('agencies.pendingRequests')}`}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Search Agent Section */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3">{t('agencies.searchAgent')}</h3>
            <div className="flex space-x-2">
              <input
                type="text"
                value={searchMobile}
                onChange={(e) => setSearchMobile(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="+994501234567"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                onClick={handleSearch}
                disabled={searching || !searchMobile.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
              >
                {searching ? t('common.loading') : t('common.search')}
              </button>
            </div>

            {searchedAgent && showJoinRequestForm && (
              <div className="mt-4 p-4 bg-white border border-gray-200 rounded-lg">
                <div className="mb-3">
                  <div className="font-medium text-gray-900">{searchedAgent.mobileNumber}</div>
                  {searchedAgent.profileData?.firstName && (
                    <div className="text-sm text-gray-600">
                      {searchedAgent.profileData.firstName} {searchedAgent.profileData.lastName}
                    </div>
                  )}
                </div>
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('common.description')} ({t('common.name')})
                  </label>
                  <textarea
                    value={joinRequestMessage}
                    onChange={(e) => setJoinRequestMessage(e.target.value)}
                    placeholder={t('agencies.sendJoinRequest')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows={2}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleSendJoinRequest}
                    disabled={sendingRequest}
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
                  >
                    {sendingRequest ? t('common.loading') : t('agencies.sendJoinRequest')}
                  </button>
                  <button
                    onClick={() => {
                      setShowJoinRequestForm(false);
                      setSearchedAgent(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            )}

            {searchedAgent === null && searchMobile && !searching && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                Agent not found. Make sure the mobile number is correct and the user is registered as an agent.
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex space-x-4 mb-4 border-b">
            <button
              onClick={() => setActiveTab('members')}
              className={`pb-2 px-1 font-medium ${
                activeTab === 'members'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('agencies.members')} ({members.length})
            </button>
            <button
              onClick={() => setActiveTab('pending')}
              className={`pb-2 px-1 font-medium ${
                activeTab === 'pending'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('agencies.pendingRequests')} ({pendingRequests.length})
            </button>
          </div>

          {/* Members Tab */}
          {activeTab === 'members' && (
            <>
              {members.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="space-y-3">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <div className="font-medium text-gray-900">
                          {member.customer?.mobileNumber || 'Unknown'}
                        </div>
                        {member.customer?.profileData?.firstName && (
                          <div className="text-sm text-gray-600">
                            {member.customer.profileData.firstName} {member.customer.profileData.lastName}
                          </div>
                        )}
                        {member.joinedAt && (
                          <div className="text-xs text-gray-500 mt-1">
                            Joined: {new Date(member.joinedAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => onRemoveMember(agency.id, member.customerId)}
                        className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        {t('agencies.removeMember')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Pending Requests Tab */}
          {activeTab === 'pending' && (
            <>
              {pendingRequests.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  {t('common.noData')}
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((request) => (
                    <div
                      key={request.id}
                      className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                    >
                      <div className="font-medium text-gray-900">
                        {request.customer?.mobileNumber || 'Unknown'}
                      </div>
                      {request.customer?.profileData?.firstName && (
                        <div className="text-sm text-gray-600">
                          {request.customer.profileData.firstName} {request.customer.profileData.lastName}
                        </div>
                      )}
                      {request.message && (
                        <div className="text-sm text-gray-700 mt-2 italic">
                          "{request.message}"
                        </div>
                      )}
                      <div className="text-xs text-gray-500 mt-2">
                        Sent: {new Date(request.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-yellow-700 mt-1 font-medium">
                        Waiting for agent approval...
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

