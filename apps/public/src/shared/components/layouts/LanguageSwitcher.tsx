'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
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
        className="px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 cursor-pointer"
        aria-label={t('language.selectLanguage')}
      >
        {supportedLanguages.map((lang) => (
          <option key={lang} value={lang}>
            {languageNames[lang]}
          </option>
        ))}
      </select>
    </div>
  );
}
