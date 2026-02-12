import { useState, useEffect } from 'react';
import { Agency } from '@apartments/shared';
import type { CreateAgencyDto, UpdateAgencyDto, BusinessApplication } from '../../../lib/api';
import { getUnlinkedApplications, linkApplicationToEntity, setEntityStatus } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { Modal, Input, Button, Checkbox, SaveIcon, Select, ImageUpload } from '../../../shared/components';
import { prepareAgencyImages } from '../../../shared/utils/prepareEntityImages';
import type { ImageItem } from '../../../shared/components/ImageUpload';

interface AgencyFormModalProps {
  agency: Agency | null;
  onClose: () => void;
  onSubmit: (data: CreateAgencyDto | UpdateAgencyDto) => Promise<void>;
}

export function AgencyFormModal({ agency, onClose, onSubmit }: AgencyFormModalProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const entityStatus = (agency as any)?.entityStatus || 'active';
  const hasOwner = !!(agency as any)?.ownerId;
  const [formData, setFormData] = useState<Omit<CreateAgencyDto, 'logoUrl' | 'bannerUrl'> & { logoUrl?: ImageItem | string; bannerUrl?: ImageItem | string; isActive?: boolean }>({
    name: agency?.name || '',
    description: agency?.description || '',
    logoUrl: agency?.logoUrl || '',
    bannerUrl: agency?.bannerUrl || '',
    address: agency?.address || '',
    workingHours: agency?.workingHours || '',
    isActive: agency?.isActive ?? true,
  });
  const [loading, setLoading] = useState(false);
  const [unlinkedApplications, setUnlinkedApplications] = useState<BusinessApplication[]>([]);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string>('');
  const [linkingApplication, setLinkingApplication] = useState(false);

  // Load unlinked applications for linking (only when editing)
  useEffect(() => {
    if (!agency?.id) return;
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      try {
        const apps = await getUnlinkedApplications(controller.signal);
        if (!cancelled) {
          setUnlinkedApplications(apps.filter(app => app.serviceType === 'agency'));
        }
      } catch (err: any) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED' && !cancelled) {
          console.error('Error loading unlinked applications:', err);
        }
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [agency?.id]);

  async function handleLinkApplication() {
    if (!agency?.id || !selectedApplicationId) return;

    try {
      setLinkingApplication(true);
      await linkApplicationToEntity(selectedApplicationId, agency.id);
      showToast('Müraciət agentliyə bağlandı. Admin məlumatları tamamladıqdan sonra sahibə göndərə bilər.', 'success');
      setSelectedApplicationId('');
      const apps = await getUnlinkedApplications();
      setUnlinkedApplications(apps.filter(app => app.serviceType === 'agency'));
    } catch (err: any) {
      showToast(err.message || 'Müraciət bağlana bilmədi', 'error');
    } finally {
      setLinkingApplication(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    try {
      const { logoUrl, bannerUrl } = await prepareAgencyImages({
        logoUrl: formData.logoUrl,
        bannerUrl: formData.bannerUrl,
      });
      await onSubmit({ ...formData, logoUrl, bannerUrl });
      onClose();
    } catch (err) {
      // Error handling is done in parent
    } finally {
      setLoading(false);
    }
  }

  async function handleSendToOwner() {
    if (!agency?.id) return;
    try {
      setLoading(true);
      await setEntityStatus('agency', agency.id, 'pending_review');
      showToast('Agentlik sahibinə baxış üçün göndərildi', 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Status yenilənə bilmədi', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={agency ? t('agencies.editAgency') : t('agencies.createAgency')}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`${t('agencies.agencyName')} *`}
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder={t('agencies.agencyName')}
        />

        <Input
          label={t('agencies.agencyDescription')}
          type="textarea"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={4}
          placeholder={t('agencies.agencyDescription')}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">{t('agencies.agencyLogo')}</label>
            <ImageUpload
              label=""
              value={formData.logoUrl ? [formData.logoUrl] : []}
              onChange={(urls) => setFormData({ ...formData, logoUrl: urls[0] || '' })}
              multiple={false}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">{t('agencies.bannerUrl')}</label>
            <ImageUpload
              label=""
              value={formData.bannerUrl ? [formData.bannerUrl] : []}
              onChange={(urls) => setFormData({ ...formData, bannerUrl: urls[0] || '' })}
              multiple={false}
            />
          </div>
        </div>

        <Input
          label={t('common.address')}
          type="text"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder={t('common.address')}
        />

        <Input
          label={t('agencies.workingHours')}
          type="text"
          value={formData.workingHours}
          onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
          placeholder={t('agencies.workingHours')}
        />

        {agency && (
          <Checkbox
            checked={formData.isActive}
            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            label={t('admin.activeListings')}
            className="items-center"
          />
        )}

        {/* Business Application Linking (only for existing agencies) */}
        {agency?.id && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">Biznes müraciətini bağla</h4>
            <p className="text-xs text-gray-500 mb-3">
              İstifadəçi biznes müraciəti göndərdikdən sonra, admin onu yaratdığı agentliyə bağlayır.
              Bağlandıqdan sonra istifadəçi agentlik səhifəsini nəzərdən keçirib dərc edə bilər.
            </p>

            {unlinkedApplications.length > 0 ? (
              <div className="space-y-3">
                <Select
                  label="Bağlanacaq müraciət"
                  value={selectedApplicationId}
                  onChange={(e) => setSelectedApplicationId(e.target.value)}
                  options={[
                    { value: '', label: 'Müraciət seçin...' },
                    ...unlinkedApplications.map(app => ({
                      value: app.id,
                      label: `${app.companyName} - ${app.name} (${app.mobileNumber})`,
                    })),
                  ]}
                />
                {selectedApplicationId && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleLinkApplication}
                    disabled={linkingApplication}
                    isLoading={linkingApplication}
                  >
                    Müraciəti bağla
                  </Button>
                )}
              </div>
            ) : (
              <div className="p-3 bg-gray-50 rounded-lg text-center">
                <p className="text-sm text-gray-500">
                  Bağlanacaq agentlik müraciəti yoxdur.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-4">
          {agency?.id && hasOwner && entityStatus === 'draft' && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleSendToOwner}
              disabled={loading}
            >
              Sahibə göndər (Baxış üçün)
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            isLoading={loading}
            icon={<SaveIcon className="w-4 h-4" />}
          >
            {agency ? t('common.update') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
