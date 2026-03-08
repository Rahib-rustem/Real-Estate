import { TrialsView } from '../modules/trials';
import { useI18n } from '../shared/contexts/I18nContext';

export function Trials() {
  const { t } = useI18n();
  return (
    <div className="py-6 pl-4 sm:pl-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('trials.title')}</h1>
        <p className="text-gray-600 mt-1">{t('trials.description')}</p>
      </div>
      <TrialsView />
    </div>
  );
}
