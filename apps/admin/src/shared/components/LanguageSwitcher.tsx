import { useI18n } from '@/shared/contexts/I18nContext';
import { supportedLanguages, Language } from '@apartments/shared';
import { Select } from './Select';

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  const languageNames: Record<Language, string> = {
    az: 'AZ',
    en: 'EN',
    ru: 'RU',
  };

  return (
    <div className="relative inline-block">
      <Select
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        options={supportedLanguages.map((lang) => ({
          value: lang,
          label: languageNames[lang],
        }))}
        className="w-auto pr-8 px-3.5 py-2 border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm text-sm font-semibold text-gray-700 hover:bg-white hover:border-gray-300 shadow-sm hover:shadow-md appearance-none"
        aria-label={t('language.selectLanguage')}
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
