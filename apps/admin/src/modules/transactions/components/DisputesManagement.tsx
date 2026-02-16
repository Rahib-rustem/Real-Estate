import { useState, useEffect, useMemo } from 'react';
import {
  getAllDisputes,
  assignDispute,
  updateDisputeNotes,
  resolveDispute,
  type TransactionDispute,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Badge, Card, DataTable, Select, Input, Modal, Checkbox, type Column, ViewIcon, CheckIcon, SaveIcon } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';

function formatDate(date: string) {
  return new Date(date).toLocaleString('az-AZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DisputeModal({
  dispute,
  onClose,
  onSuccess,
}: {
  dispute: TransactionDispute;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [adminNotes, setAdminNotes] = useState(dispute.adminNotes || '');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState<'RESOLVED' | 'REJECTED'>('RESOLVED');
  const [issueRefund, setIssueRefund] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [processing, setProcessing] = useState(false);

  const handleAssign = async () => {
    try {
      setProcessing(true);
      await assignDispute(dispute.id);
      onSuccess();
    } catch (error) {
      console.error('Error assigning dispute:', error);
      alert(t('admin.failedToAssignDispute'));
    } finally {
      setProcessing(false);
    }
  };

  const handleUpdateNotes = async () => {
    try {
      setProcessing(true);
      await updateDisputeNotes(dispute.id, adminNotes);
      alert('Notes updated successfully');
    } catch (error) {
      console.error('Error updating notes:', error);
      alert(t('admin.failedToUpdateNotes'));
    } finally {
      setProcessing(false);
    }
  };

  const handleResolve = async () => {
    try {
      setProcessing(true);
      await resolveDispute(dispute.id, {
        status: resolutionStatus,
        resolutionNotes,
        issueRefund,
        refundAmount: issueRefund ? refundAmount : undefined,
      });
      onSuccess();
    } catch (error) {
      console.error('Error resolving dispute:', error);
      alert(t('admin.failedToResolveDispute'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('admin.disputeDetails')}
      size="lg"
    >
      <div className="space-y-6">
        <Card padding="md" className="bg-gray-50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm font-medium text-gray-500">{t('admin.customer')}:</span>
              <div className="text-sm text-gray-900">{dispute.customer?.profileData?.firstName || t('admin.nA')}</div>
              <div className="text-xs text-gray-500">{dispute.customer?.mobileNumber}</div>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">{t('admin.status')}:</span>
              <div className="mt-1">
                <Badge
                  variant={
                    dispute.status === 'RESOLVED' ? 'success' :
                    dispute.status === 'INVESTIGATING' ? 'info' :
                    dispute.status === 'REJECTED' ? 'error' : 'warning'
                  }
                >
                  {dispute.status}
                </Badge>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm font-medium text-gray-500">{t('admin.reason')}:</span>
            <div className="text-sm text-gray-900 mt-1">{dispute.reason}</div>
          </div>
          <div className="mt-2">
            <span className="text-sm font-medium text-gray-500">{t('common.description')}:</span>
            <div className="text-sm text-gray-900 mt-1">{dispute.description}</div>
          </div>
        </Card>

        {dispute.status === 'OPEN' && !dispute.assignedToId && (
          <Button
            variant="primary"
            fullWidth
            icon={<CheckIcon className="w-4 h-4" />}
            onClick={handleAssign}
            disabled={processing}
            isLoading={processing}
          >
            {t('admin.assignToMe')}
          </Button>
        )}

        <div>
          <Input
            label={t('admin.adminNotes')}
            type="textarea"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder={t('admin.addInternalNotes') + '...'}
            rows={3}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<SaveIcon className="w-4 h-4" />}
            onClick={handleUpdateNotes}
            disabled={processing}
            isLoading={processing}
            className="mt-2"
          >
            {t('admin.updateNotes')}
          </Button>
        </div>

        {(dispute.status === 'OPEN' || dispute.status === 'INVESTIGATING') && (
          <div className="border-t border-gray-200 pt-6">
            <h4 className="font-medium text-gray-900 mb-4">{t('admin.resolveDispute')}</h4>

            <div className="space-y-4">
              <Select
                label={t('admin.resolution')}
                value={resolutionStatus}
                onChange={(e) => setResolutionStatus(e.target.value as 'RESOLVED' | 'REJECTED')}
                options={[
                  { value: 'RESOLVED', label: t('admin.approveCustomerClaim') },
                  { value: 'REJECTED', label: t('admin.denyCustomerClaim') },
                ]}
              />

              <Input
                label={t('admin.resolutionNotes')}
                type="textarea"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder={t('admin.explainResolution')}
                rows={3}
              />

              {resolutionStatus === 'RESOLVED' && (
                <div className="space-y-3">
                  <Checkbox
                    checked={issueRefund}
                    onChange={(e) => setIssueRefund(e.target.checked)}
                    label={t('admin.issueRefundToCustomer')}
                  />

                  {issueRefund && (
                    <Input
                      label={t('admin.refundAmountAZN')}
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(parseFloat(e.target.value))}
                      min={0}
                      step="0.01"
                    />
                  )}
                </div>
              )}

              <Button
                variant="success"
                fullWidth
                icon={<CheckIcon className="w-4 h-4" />}
                onClick={handleResolve}
                disabled={processing || !resolutionNotes}
                isLoading={processing}
              >
                {t('admin.submitResolution')}
              </Button>
            </div>
          </div>
        )}

        {dispute.status === 'RESOLVED' || dispute.status === 'REJECTED' ? (
          <Card padding="md" className="bg-green-50 border-green-200">
            <h4 className="font-medium text-green-900 mb-2">{t('admin.resolution')}</h4>
            <div className="text-sm text-green-800">{dispute.resolutionNotes}</div>
            {dispute.resolvedAt && (
              <div className="text-xs text-green-600 mt-2">
                {t('admin.resolvedOn')} {new Date(dispute.resolvedAt).toLocaleString('az-AZ')}
              </div>
            )}
          </Card>
        ) : null}

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
          <Button
            variant="ghost"
            onClick={onClose}
          >
            {t('common.close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function DisputesManagement() {
  const { t } = useI18n();
  const [disputes, setDisputes] = useState<TransactionDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedDispute, setSelectedDispute] = useState<TransactionDispute | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);

  useEffect(() => {
    fetchDisputes();
  }, [page, statusFilter, pageSize]);
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllDisputes({
        page,
        limit: pageSize,
        status: statusFilter,
      });
      setDisputes(response.data);
      setTotal(response.total);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleDisputeClick = (dispute: TransactionDispute) => {
    setSelectedDispute(dispute);
    setShowDisputeModal(true);
  };

  const columns: Column<TransactionDispute>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, dispute) => <div className="text-sm text-gray-900">{formatDate(dispute.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.disputeId'),
      render: (_, dispute) => (
        <div className="text-sm font-mono text-gray-600">{dispute.id.substring(0, 8)}...</div>
      ),
      sortable: true,
    },
    {
      key: 'customer',
      label: t('admin.customer'),
      render: (_, dispute) => (
        <div>
          <div className="text-sm text-gray-900">
            {dispute.customer?.profileData?.firstName || t('admin.nA')}
          </div>
          <div className="text-xs text-gray-500">
            {dispute.customer?.mobileNumber}
          </div>
        </div>
      ),
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_, dispute) => (
        <div>
          <div className="font-medium text-sm text-gray-900">{dispute.reason}</div>
          <div className="text-xs text-gray-500 mt-1">{dispute.description}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, dispute) => (
        <Badge
          variant={
            dispute.status === 'RESOLVED' ? 'success' :
            dispute.status === 'INVESTIGATING' ? 'info' :
            dispute.status === 'REJECTED' ? 'error' : 'warning'
          }
        >
          {dispute.status}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'assignedTo',
      label: t('admin.assignedTo'),
      render: (_, dispute) => (
        <div className="text-sm text-gray-900">
          {dispute.assignedTo?.profileData?.firstName || t('admin.unassigned')}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_, dispute) => (
        <Button
          variant="ghost"
          size="sm"
          icon={<ViewIcon className="w-4 h-4" />}
          onClick={() => handleDisputeClick(dispute)}
        >
          {t('admin.viewDetails')}
        </Button>
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="flex gap-4">
          <div className="flex-1">
            <Select
              label={t('admin.status')}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: t('admin.allStatuses') },
                { value: 'OPEN', label: t('admin.open') },
                { value: 'INVESTIGATING', label: t('admin.investigating') },
                { value: 'RESOLVED', label: t('admin.resolved') },
                { value: 'REJECTED', label: t('admin.rejected') },
              ]}
            />
          </div>
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={disputes}
        loading={loading}
        error={error}
        onRetry={fetchDisputes}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-disputes"
        showLastUpdated={true}
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
          onPageSizeChange: (nextLimit) => {
            setPageSize(nextLimit);
            setPage(1);
          },
        }}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noDisputesFound')}
      />

      {showDisputeModal && selectedDispute && (
        <DisputeModal
          dispute={selectedDispute}
          onClose={() => {
            setShowDisputeModal(false);
            setSelectedDispute(null);
          }}
          onSuccess={() => {
            fetchDisputes();
            setShowDisputeModal(false);
            setSelectedDispute(null);
          }}
        />
      )}
    </div>
  );
}
