import { useState } from 'react';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { Agency } from '@apartments/shared';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { usePagedQuery } from '@/shared/hooks/usePagedQuery';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { PageHeader, Card, CardHeader, CardContent, ConfirmModal, EmptyState, Skeleton, Alert, Button, Input, PlusIcon } from '@/shared/components';
import {
  useGetAgenciesQuery,
  useCreateAgencyMutation,
  useUpdateAgencyMutation,
  useDeleteAgencyMutation,
  useGetAgencyMembersQuery,
  useAddAgencyMemberMutation,
  useRemoveAgencyMemberMutation,
  useGetAgencyPendingRequestsQuery,
  useSendJoinRequestMutation,
  useLazySearchAgentQuery,
  type CreateAgencyDto,
  type UpdateAgencyDto,
} from '@/api/agenciesApi';
import { AgencyFormModal, MembersModal, AgencyCard, AgencyDetailModal } from '@/modules/agencies/components';

const PAGE_SIZE = 12;

export function AgenciesView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [viewingAgency, setViewingAgency] = useState<Agency | null>(null);
  const deleteModal = useConfirmModal();
  const removeMemberModal = useConfirmModal();
  const [pendingRemove, setPendingRemove] = useState<{ agencyId: string; customerId: string } | null>(null);

  const { page, setPage, search, setSearch, debouncedSearch } = usePagedQuery({
    initialPageSize: PAGE_SIZE,
  });

  const { data: agenciesResponse, isLoading, isFetching, error } = useGetAgenciesQuery({
    includeInactive: true,
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
  });

  const agencies = agenciesResponse?.data ?? [];
  const totalPages = agenciesResponse?.totalPages ?? 1;
  const total = agenciesResponse?.total ?? 0;

  const [createAgency] = useCreateAgencyMutation();
  const [updateAgency] = useUpdateAgencyMutation();
  const [deleteAgency] = useDeleteAgencyMutation();
  const [addAgencyMember] = useAddAgencyMemberMutation();
  const [removeAgencyMember] = useRemoveAgencyMemberMutation();
  const [sendJoinRequest] = useSendJoinRequestMutation();
  const [searchAgent] = useLazySearchAgentQuery();

  const { data: members = [], refetch: refetchMembers } = useGetAgencyMembersQuery(selectedAgency?.id ?? '', {
    skip: !selectedAgency,
  });
  const { data: pendingRequests = [], refetch: refetchPendingRequests } = useGetAgencyPendingRequestsQuery(
    selectedAgency?.id ?? '',
    { skip: !selectedAgency }
  );

  const handleRefreshMembers = async () => {
    await refetchMembers();
    await refetchPendingRequests();
  };

  const [deletingAgencyId, setDeletingAgencyId] = useState<string | null>(null);

  async function handleCreate(data: CreateAgencyDto) {
    try {
      await createAgency(data).unwrap();
      setShowCreateModal(false);
      showToast(t('success.created'), 'success');
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  async function handleUpdate(id: string, data: UpdateAgencyDto) {
    try {
      await updateAgency({ id, data }).unwrap();
      setEditingAgency(null);
      showToast(t('success.updated'), 'success');
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  function handleDelete(id: string) {
    setDeletingAgencyId(id);
    deleteModal.open();
  }

  async function confirmDelete() {
    if (!deletingAgencyId) return;

    try {
      await deleteAgency(deletingAgencyId).unwrap();
      showToast(t('success.deleted'), 'success');
      deleteModal.close();
      setDeletingAgencyId(null);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  function handleViewMembers(agency: Agency) {
    setSelectedAgency(agency);
    setShowMembersModal(true);
  }

  async function handleAddMember(agencyId: string, customerId: string) {
    try {
      await addAgencyMember({ agencyId, customerId }).unwrap();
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
      await removeAgencyMember(pendingRemove).unwrap();
      showToast(t('success.deleted'), 'success');
      removeMemberModal.close();
      setPendingRemove(null);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    }
  }

  const errorMessage = error ? getApiErrorMessage(error, t('errors.generic')) : null;

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('agencies.title')}
        description={t('agencies.description')}
        action={{
          label: t('agencies.createAgency'),
          onClick: () => setShowCreateModal(true),
          icon: <PlusIcon className="w-4 h-4" />,
        }}
      />

      <Alert variant="info">
        {t('agencies.creationInfo')}
      </Alert>

      {/* Search */}
      <div className="max-w-md">
        <Input
          placeholder={t('common.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

      {isLoading ? (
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
          description={debouncedSearch ? t('admin.tryAdjustingSearch') : t('agencies.noAgenciesFound')}
          action={
            !debouncedSearch ? (
              <Button variant="primary" onClick={() => setShowCreateModal(true)} icon={<PlusIcon className="w-4 h-4" />}>
                {t('agencies.createAgency')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${isFetching ? 'opacity-60 pointer-events-none' : ''}`}>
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <p className="text-sm text-gray-600">
                {t('common.showingOf', { count: String(agencies.length), total: String(total) })}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1 || isFetching}
                >
                  {t('common.previous')}
                </Button>
                <span className="text-sm text-gray-600 px-2">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages || isFetching}
                >
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </>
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
          }}
          onSearchAgent={async (mobileNumber) => {
            const result = await searchAgent(mobileNumber).unwrap();
            return result ?? null;
          }}
          onSendJoinRequest={async (customerId, message) => {
            await sendJoinRequest({ agencyId: selectedAgency.id, customerId, message }).unwrap();
            await handleRefreshMembers();
          }}
          onAddMember={handleAddMember}
          onRemoveMember={(agencyId, customerId) => {
            requestRemoveMember(agencyId, customerId);
            return Promise.resolve();
          }}
          onRefresh={handleRefreshMembers}
        />
      )}
    </div>
  );
}
