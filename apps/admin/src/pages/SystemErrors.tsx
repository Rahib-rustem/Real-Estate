import { useI18n } from '../shared/contexts/I18nContext';
import { AllNotificationsView } from '../modules/notifications';

export function SystemErrors() {
  const { t } = useI18n();
  return (
    <AllNotificationsView
      presetFetchParams={{ category: 'system', type: 'error' }}
      presetTitle={t('admin.systemErrors', { defaultValue: 'System Errors' })}
    />
  );
}
