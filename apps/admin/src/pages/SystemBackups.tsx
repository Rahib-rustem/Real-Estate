import { useI18n } from '../shared/contexts/I18nContext';
import { AllNotificationsView } from '../modules/notifications';

export function SystemBackups() {
  const { t } = useI18n();
  return (
    <AllNotificationsView
      presetFetchParams={{ category: 'system', metadataSource: 'backup' }}
      presetTitle={t('admin.systemBackups', { defaultValue: 'System Backups' })}
    />
  );
}
