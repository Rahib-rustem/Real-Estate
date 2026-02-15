import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { Agency } from '@apartments/shared';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Card, CardHeader, CardContent, ConfirmModal, EmptyState, Skeleton, Alert } from '../../../shared/components';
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
} from '../../../lib/api';
import { AgencyFormModal, MembersModal, AgencyCard, AgencyDetailModal } from '../components';

export function AgenciesView() {
  const { t } = useI18n();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);
  const deleteModal = useConfirmModal();
  const removeMemberModal = useConfirmModal();
  const [pendingRemove, setPendingRemove] = useState<{ agencyId: string; customerId: string } | null>(null);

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
      setError(getApiErrorMessage(err, t('errors.generic')));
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
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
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
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  const [deletingAgencyId, setDeletingAgencyId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeletingAgencyId(id);
    deleteModal.open();
  }

  async function confirmDelete() {
    if (!deletingAgencyId) return;

    try {
      await deleteAgency(deletingAgencyId);
      showToast(t('success.deleted'), 'success');
      deleteModal.close();
      setDeletingAgencyId(null);
      await loadAgencies();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  async function loadAgencyMembers(agencyId: string) {
    try {
      const data = await getAgencyMembers(agencyId);
      setMembers(data);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  async function loadAvailableAgents() {
    try {
      await getAvailableAgents();
      // Available agents are loaded but not currently displayed in UI
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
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
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  function requestRemoveMember(agencyId: string, customerId: string) {
    setPendingRemove({ agencyId, customerId });
    removeMemberModal.open();
  }

  async function confirmRemoveMember() {
    if (!pendingRemove) return;
    try {
      await removeAgencyMember(pendingRemove.agencyId, pendingRemove.customerId);
      showToast(t('success.deleted'), 'success');
      await loadAgencyMembers(pendingRemove.agencyId);
      await loadAvailableAgents();
      removeMemberModal.close();
      setPendingRemove(null);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('agencies.title')}
        description={t('agencies.description')}
      />

      <Alert variant="info">
        Agentliklər yalnız biznes müraciətinin admin tərəfindən təsdiqlənməsindən sonra yaradılır.
        Yeni agentlik üçün əvvəlcə “Biznes müraciətləri” səhifəsindən müraciəti təsdiqləyin.
      </Alert>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <Skeleton variant="rectangular" width="100%" height={128} className="mb-4" />
              <CardHeader>
                <Skeleton variant="text" width="60%" height={20} className="mb-2" />
                <Skeleton variant="text" width="100%" height={16} />
              </CardHeader>
              <CardContent>
                <Skeleton variant="text" width="80%" height={14} className="mb-2" />
                <Skeleton variant="text" width="90%" height={14} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : agencies.length === 0 ? (
        <EmptyState
          icon={
            <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
          title={t('common.noData')}
          description={t('agencies.noAgenciesFound')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agencies.map((agency) => (
            <AgencyCard
              key={agency.id}
              agency={agency}
              onView={setViewingAgency}
              onViewMembers={handleViewMembers}
              onEdit={setEditingAgency}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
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

      {/* Remove Member Confirmation Modal */}
      <ConfirmModal
        isOpen={removeMemberModal.isOpen}
        onClose={() => {
          removeMemberModal.close();
          setPendingRemove(null);
        }}
        onConfirm={confirmRemoveMember}
        type="warning"
        title={t('agencies.removeMember')}
        message={t('agencies.confirmRemoveMember')}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Agency Detail Modal */}
      {viewingAgency && (
        <AgencyDetailModal
          agency={viewingAgency}
          onClose={() => setViewingAgency(null)}
          onViewMembers={handleViewMembers}
          onEdit={(agency) => {
            setViewingAgency(null);
            setEditingAgency(agency);
          }}
        />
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
            ? (data) => handleUpdate(editingAgency.id, data as UpdateAgencyDto)
            : (data) => handleCreate(data as CreateAgencyDto)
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
          onAddMember={handleAddMember}
          onRemoveMember={(agencyId, customerId) => { requestRemoveMember(agencyId, customerId); return Promise.resolve(); }}
          onRefresh={async () => {
            await loadAgencyMembers(selectedAgency.id);
            await loadPendingRequests(selectedAgency.id);
          }}
        />
      )}
    </div>
  );
}
