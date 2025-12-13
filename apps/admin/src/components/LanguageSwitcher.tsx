import { useI18n } from '../contexts/I18nContext';
import { supportedLanguages, Language } from '@apartments/shared';

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  const languageNames: Record<Language, string> = {
    az: 'AZ',
    en: 'EN',
    ru: 'RU',
  };

  return (
    <div className="relative inline-block">
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        className="px-3.5 py-2 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm text-sm font-semibold text-gray-700 hover:bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-md appearance-none pr-8"
        aria-label={t('language.selectLanguage')}
      >
        {supportedLanguages.map((lang) => (
          <option key={lang} value={lang}>
            {languageNames[lang]}
          </option>
        ))}
      </select>
      <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}

