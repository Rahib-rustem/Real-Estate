import { useState } from 'react';
import { Agency } from '@apartments/shared';
import type { CreateAgencyDto, UpdateAgencyDto } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Modal, Input, Button, Checkbox, SaveIcon } from '../../../shared/components';

interface AgencyFormModalProps {
  agency: Agency | null;
  onClose: () => void;
  onSubmit: (data: CreateAgencyDto | UpdateAgencyDto) => Promise<void>;
}

export function AgencyFormModal({ agency, onClose, onSubmit }: AgencyFormModalProps) {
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
          <Input
            label={t('agencies.agencyLogo')}
            type="url"
            value={formData.logoUrl}
            onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
            placeholder="https://..."
          />

          <Input
            label={t('agencies.bannerUrl')}
            type="url"
            value={formData.bannerUrl}
            onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
            placeholder="https://..."
          />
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

        <div className="flex justify-end space-x-3 pt-4">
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
