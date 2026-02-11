'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
import { supportedLanguages, Language } from '@/lib/apartments-shared';
import { Select } from '@/design-system';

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
        aria-label={t('language.selectLanguage')}
        containerClassName="min-w-[80px]"
      />
    </div>
  );
}
