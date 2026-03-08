import { useState, useEffect, useMemo } from 'react';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import {
  PageHeader,
  Button,
  DataTable,
  Alert,
  Input,
  ConfirmModal,
  Modal,
  Radio,
  Badge,
  Card,
  SegmentedControl,
  type Column,
  type SegmentedControlOption,
  ApproveIcon,
  RejectIcon,
  RefreshIcon,
} from '../../../shared/components';
import type { BusinessApplication } from '../../../lib/api';
import {
  getBusinessApplications,
  approveBusinessApplication,
  rejectBusinessApplication,
  sendNoteToApplicant,
} from '../../../lib/api';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { formatDate, formatDateOnly } from '../../../shared/utils/date';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Gözləmədə',
  approved: 'Təsdiqlənib',
  rejected: 'Rədd edilib',
};

const SERVICE_TYPE_LABELS: Record<string, string> = {
  agency: 'Agentlik',
  residential_complex: 'Yaşayış Kompleksi',
};

const REJECT_DEFAULT_MESSAGE = 'Sorğunuz adminstrator tərəfindən ləğv edilmişdir';

const QEYD_AUTO_MESSAGES: { value: string; label: string }[] = [
  { value: 'holiday_wait', label: 'Bayramdır / tətildir, bir neçə gün gözləyin' },
  { value: 'under_review', label: 'Müraciətiniz nəzərdən keçirilir, qısa müddətdə cavab verəcəyik' },
  { value: 'additional_docs', label: 'Əlavə sənəd tələb olunur, gözləyin' },
  { value: 'processing_delay', label: 'Müraciətlər çoxdur, bir neçə gün gözləyin' },
];

const STATUS_FILTER_OPTIONS: SegmentedControlOption[] = [
  { value: 'pending', label: 'Gözləmədə' },
  { value: 'all', label: 'Hamısı' },
  { value: 'approved', label: 'Təsdiqlənib' },
  { value: 'rejected', label: 'Rədd edilib' },
];

function statusBadgeVariant(v: string): 'warning' | 'success' | 'error' {
  return v === 'pending' ? 'warning' : v === 'approved' ? 'success' : 'error';
}

export function BusinessApplicationsView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<BusinessApplication | null>(null);

  // Independent Qeyd (send before approve/reject): hidden by default, show on "Mesaj göndərin" click
  const [showQeydForm, setShowQeydForm] = useState(false);
  const [qeydSource, setQeydSource] = useState<'auto' | 'custom'>('auto');
  const [qeydAutoSelected, setQeydAutoSelected] = useState('');
  const [qeydCustom, setQeydCustom] = useState('');
  const [sendingNote, setSendingNote] = useState(false);

  // Reject modal: default system message or own (no dropdown)
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectSource, setRejectSource] = useState<'default' | 'custom'>('default');
  const [rejectCustom, setRejectCustom] = useState('');

  const approveModal = useConfirmModal();

  useEffect(() => {
    loadApplications();
  }, [statusFilter]);

  async function loadApplications() {
    try {
      setLoading(true);
      setError(null);
      const status = statusFilter === 'all' ? undefined : statusFilter;
      const data = await getBusinessApplications(status);
      setApplications(data);
    } catch (err: any) {
      const msg = getApiErrorMessage(err, 'Xəta baş verdi');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  function openDetail(app: BusinessApplication) {
    setSelectedApp(app);
    setShowQeydForm(false);
    setQeydSource('auto');
    setQeydAutoSelected('');
    setQeydCustom('');
    setRejectSource('default');
    setRejectCustom('');
  }

  function closeDetail() {
    setSelectedApp(null);
    setShowQeydForm(false);
    setQeydAutoSelected('');
    setQeydCustom('');
    setRejectModalOpen(false);
  }

  function getQeydNote(): string {
    if (qeydSource === 'auto' && qeydAutoSelected) {
      const m = QEYD_AUTO_MESSAGES.find((x) => x.value === qeydAutoSelected);
      return m ? m.label : '';
    }
    if (qeydSource === 'custom') return qeydCustom.trim();
    return '';
  }

  async function handleSendNote() {
    const note = getQeydNote();
    if (!selectedApp || !note) return;
    try {
      setSendingNote(true);
      const updated = await sendNoteToApplicant(selectedApp.id, note);
      showToast('Qeyd müraciətçiyə göndərildi', 'success');
      setSelectedApp(updated);
      setQeydAutoSelected('');
      setQeydCustom('');
      await loadApplications();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Qeyd göndərilə bilmədi'), 'error');
    } finally {
      setSendingNote(false);
    }
  }

  async function handleApprove(id: string) {
    try {
      setProcessingId(id);
      await approveBusinessApplication(id);
      showToast('Müraciət təsdiqləndi', 'success');
      approveModal.close();
      setSelectedApp(null);
      await loadApplications();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Xəta baş verdi'), 'error');
    } finally {
      setProcessingId(null);
    }
  }

  function getRejectReason(): string {
    if (rejectSource === 'default') return REJECT_DEFAULT_MESSAGE;
    return rejectCustom.trim();
  }

  async function handleReject() {
    const reason = getRejectReason();
    if (!reason || !selectedApp) return;
    if (rejectSource === 'custom' && !rejectCustom.trim()) return;
    try {
      setProcessingId(selectedApp.id);
      await rejectBusinessApplication(selectedApp.id, reason);
      showToast('Müraciət rədd edildi', 'success');
      setRejectModalOpen(false);
      setSelectedApp(null);
      setRejectCustom('');
      await loadApplications();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Xəta baş verdi'), 'error');
    } finally {
      setProcessingId(null);
    }
  }

  const rejectReasonValid =
    rejectSource === 'default' || (rejectSource === 'custom' && rejectCustom.trim().length > 0);
  const qeydNoteValid = getQeydNote().length > 0;

  const columns: Column<BusinessApplication>[] = useMemo(
    () => [
      {
        key: 'companyName',
        label: 'Şirkət',
        render: (v) => <span className="font-medium text-gray-900">{v}</span>,
      },
      {
        key: 'name',
        label: 'Ad',
      },
      {
        key: 'mobileNumber',
        label: 'Mobil',
      },
      {
        key: 'email',
        label: 'E-poçt',
      },
      {
        key: 'serviceType',
        label: 'Xidmət növü',
        render: (v) => (
          <Badge variant="info" size="sm">
            {SERVICE_TYPE_LABELS[v] ?? v}
          </Badge>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (v) => (
          <Badge variant={statusBadgeVariant(v)} size="sm">
            {STATUS_LABELS[v] ?? v}
          </Badge>
        ),
      },
      {
        key: 'createdAt',
        label: 'Tarix',
        render: (v) => formatDateOnly(v),
      },
      {
        key: 'adminNotes',
        label: 'Admin qeydi',
        render: (v) =>
          v ? (
            <span className="text-gray-700 truncate max-w-[120px] inline-block" title={v}>
              {v}
            </span>
          ) : (
            '—'
          ),
      },
    ],
    []
  );

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title="Biznes müraciətləri"
        description="İstifadəçilərin biznes səhifəsi yaratmaq üçün müraciətləri"
      />

      <Card padding="md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="overflow-x-auto">
            <SegmentedControl
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as StatusFilter)}
              size="sm"
              className="min-w-max"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshIcon className="w-4 h-4" />}
            onClick={loadApplications}
          >
            {t('common.refresh')}
          </Button>
        </div>
      </Card>

      {error && (
        <Alert variant="error" title={t('common.error')} description={error} className="mb-4" />
      )}

      <DataTable<BusinessApplication>
        columns={columns}
        data={applications}
        loading={loading}
        error={error}
        onRetry={loadApplications}
        rowKey={(row) => row.id}
        onRowClick={openDetail}
        searchable
        searchPlaceholder={t('businessApplications.search')}
        filterable
        columnVisibilityStorageKey="admin-business-applications"
        emptyTitle={t('businessApplications.noApplications')}
        emptyDescription={
          statusFilter === 'pending'
            ? t('businessApplications.noPending')
            : t('businessApplications.noFiltered')
        }
      />

      {/* Detail modal */}
      <Modal
        isOpen={!!selectedApp}
        onClose={closeDetail}
        title={selectedApp ? `${t('businessApplications.application')}: ${selectedApp.companyName}` : ''}
        size="lg"
        footer={
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={closeDetail}>
              {t('businessApplications.close')}
            </Button>
          </div>
        }
      >
        {selectedApp && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.company')}</span>
                <p className="font-medium text-gray-900">{selectedApp.companyName}</p>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.name')}</span>
                <p className="font-medium text-gray-900">{selectedApp.name}</p>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.mobile')}</span>
                <p className="font-medium text-gray-900">{selectedApp.mobileNumber}</p>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.email')}</span>
                <p className="font-medium text-gray-900">{selectedApp.email}</p>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.serviceType')}</span>
                <p className="font-medium text-gray-900">
                  {SERVICE_TYPE_LABELS[selectedApp.serviceType] ?? selectedApp.serviceType}
                </p>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.status')}</span>
                <Badge variant={statusBadgeVariant(selectedApp.status)} size="sm">
                  {STATUS_LABELS[selectedApp.status] ?? selectedApp.status}
                </Badge>
              </div>
              <div>
                <span className="text-gray-500 block mb-0.5">{t('businessApplications.date')}</span>
                <p className="font-medium text-gray-900">
                  {formatDate(selectedApp.createdAt)}
                </p>
              </div>
              {selectedApp.adminNotes && (
                <div className="sm:col-span-2">
                  <span className="text-gray-500 block mb-1">{t('businessApplications.adminNotes')}</span>
                  <Card padding="sm" className="bg-gray-50 border-gray-200">
                    <p className="text-sm font-medium text-gray-900">{selectedApp.adminNotes}</p>
                  </Card>
                </div>
              )}
              {selectedApp.applicantNote && (
                <div className="sm:col-span-2">
                  <span className="text-gray-500 block mb-1">
                    {t('businessApplications.applicantNote')}
                    {selectedApp.applicantNoteAt && (
                      <span className="ml-2 text-xs text-gray-400">
                        ({formatDate(selectedApp.applicantNoteAt)})
                      </span>
                    )}
                  </span>
                  <Card padding="sm" className="bg-blue-50 border-blue-200">
                    <p className="text-sm font-medium text-gray-900">{selectedApp.applicantNote}</p>
                  </Card>
                </div>
              )}
            </div>

            {selectedApp.status === 'pending' && (
              <>
                {showQeydForm && (
                  <div className="border-t border-gray-200 pt-5 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('businessApplications.noteLabel')}
                      </label>
                      <p className="text-xs text-gray-500">
                        {t('businessApplications.noteHelp')}
                      </p>
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <Radio
                          name="qeydSource"
                          value="auto"
                          checked={qeydSource === 'auto'}
                          onChange={() => {
                            setQeydSource('auto');
                            setQeydCustom('');
                          }}
                          label={t('businessApplications.autoMessage')}
                        />
                        {qeydSource === 'auto' && (
                          <div className="ml-6 flex flex-col gap-2 pl-1">
                            {QEYD_AUTO_MESSAGES.map((m) => (
                              <Radio
                                key={m.value}
                                name="qeydAuto"
                                value={m.value}
                                checked={qeydAutoSelected === m.value}
                                onChange={() => setQeydAutoSelected(m.value)}
                                label={m.label}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <div>
                        <Radio
                          name="qeydSource"
                          value="custom"
                          checked={qeydSource === 'custom'}
                          onChange={() => {
                            setQeydSource('custom');
                            setQeydAutoSelected('');
                          }}
                          label="Öz mesajım"
                        />
                        {qeydSource === 'custom' && (
                          <div className="ml-6 mt-2">
                            <Input
                              type="textarea"
                              value={qeydCustom}
                              onChange={(e) => setQeydCustom(e.target.value)}
                              placeholder={t('businessApplications.notePlaceholder')}
                              rows={3}
                              className="w-full"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleSendNote}
                      disabled={!qeydNoteValid || sendingNote}
                      isLoading={sendingNote}
                      loadingText="Göndərilir..."
                    >
                      Göndər
                    </Button>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-5 border-t border-gray-200 items-center">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<ApproveIcon className="w-4 h-4" />}
                    onClick={() => approveModal.open()}
                    disabled={!!processingId}
                  >
                    {processingId === selectedApp.id ? 'Gözləyin...' : 'Təsdiq et'}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    icon={<RejectIcon className="w-4 h-4" />}
                    onClick={() => setRejectModalOpen(true)}
                    disabled={!!processingId}
                  >
                    Rədd et
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowQeydForm((v) => !v)}
                  >
                    {showQeydForm ? 'Gizlət' : 'Mesaj göndərin'}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      {/* Approve confirm */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={() => approveModal.close()}
        onConfirm={() => selectedApp && handleApprove(selectedApp.id)}
        type="approve"
        title="Müraciəti təsdiq et"
        message="Bu biznes müraciətini təsdiq etmək istədiyinizə əminsiniz?"
        confirmText="Təsdiq et"
        cancelText="Ləğv et"
        isLoading={!!selectedApp && processingId === selectedApp.id}
        details={
          selectedApp ? (
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                <span className="font-medium">Şirkət:</span> {selectedApp.companyName}
              </p>
              <p>
                <span className="font-medium">Ad:</span> {selectedApp.name}
              </p>
            </div>
          ) : null
        }
      />

      {/* Reject modal: default system message or own (no dropdown) */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => {
          setRejectModalOpen(false);
          setRejectCustom('');
        }}
        title="Müraciəti rədd et"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setRejectModalOpen(false);
                setRejectCustom('');
              }}
            >
              Ləğv et
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleReject}
              disabled={!rejectReasonValid || !!processingId}
            >
              {processingId ? 'Gözləyin...' : 'Rədd et'}
            </Button>
          </div>
        }
      >
        <p className="text-gray-700 mb-4">
          Rədd etmək istədiyinizə əminsiniz? <strong>Səbəb mütləq daxil edilməlidir.</strong>
        </p>

        <div className="space-y-4">
          <div>
            <Radio
              name="rejectSource"
              value="default"
              checked={rejectSource === 'default'}
              onChange={() => setRejectSource('default')}
              label="Default sistem mesajı"
            />
            {rejectSource === 'default' && (
              <p className="ml-6 mt-1 text-sm text-gray-600 italic">
                {REJECT_DEFAULT_MESSAGE}
              </p>
            )}
          </div>
          <div>
            <Radio
              name="rejectSource"
              value="custom"
              checked={rejectSource === 'custom'}
              onChange={() => setRejectSource('custom')}
              label="Öz mesajım"
            />
            {rejectSource === 'custom' && (
              <div className="ml-6 mt-2">
                <Input
                  type="textarea"
                  label="Rədd səbəbi (mütləq)"
                  value={rejectCustom}
                  onChange={(e) => setRejectCustom(e.target.value)}
                  placeholder={t('businessApplications.rejectPlaceholder')}
                  rows={4}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
