import { ReactNode } from 'react';
import { Button } from './Button';
import { Input } from './Input';

export type Language = 'az' | 'ru' | 'en';

interface LanguageTabsProps {
  activeLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  hasContent: (lang: Language) => boolean;
  accentColor?: 'blue' | 'pink' | 'green' | 'purple' | 'indigo';
}

const languageLabels = {
  az: 'Azərbaycan',
  ru: 'Русский',
  en: 'English',
};

const accentColors = {
  blue: 'border-blue-600 text-blue-600',
  pink: 'border-pink-600 text-pink-600',
  green: 'border-green-600 text-green-600',
  purple: 'border-purple-600 text-purple-600',
  indigo: 'border-indigo-600 text-indigo-600',
};

export function LanguageTabs({
  activeLanguage,
  onLanguageChange,
  hasContent,
  accentColor = 'blue',
}: LanguageTabsProps) {
  return (
    <div className="flex gap-2 mb-3 border-b border-gray-200">
      {(['az', 'ru', 'en'] as Language[]).map((lang) => (
        <Button
          key={lang}
          type="button"
          onClick={() => onLanguageChange(lang)}
          variant="ghost"
          size="sm"
          className={`px-4 py-2 text-sm font-medium border-b-2 rounded-none transition-colors relative ${
            activeLanguage === lang
              ? accentColors[accentColor]
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          {languageLabels[lang]}
          {hasContent(lang) && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full"></span>
          )}
        </Button>
      ))}
    </div>
  );
}

interface LanguageInputFieldProps {
  label: string;
  activeLanguage: Language;
  values: {
    az: string;
    ru: string;
    en: string;
  };
  onChange: (lang: Language, value: string) => void;
  required?: boolean;
  placeholder?: {
    az?: string;
    ru?: string;
    en?: string;
  };
  type?: 'text' | 'textarea';
  rows?: number;
  className?: string;
}

export function LanguageInputField({
  label,
  activeLanguage,
  values,
  onChange,
  required = false,
  placeholder,
  type = 'text',
  rows = 4,
  className = '',
}: LanguageInputFieldProps) {
  const defaultPlaceholders = {
    az: 'Azərbaycan dilində daxil edin',
    ru: 'Введите на русском',
    en: 'Enter in English',
  };

  const placeholders = { ...defaultPlaceholders, ...placeholder };

  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {type === 'textarea' ? (
        <>
          {activeLanguage === 'az' && (
            <Input
              type="textarea"
              value={values.az}
              onChange={(e) => onChange('az', e.target.value)}
              rows={rows}
              placeholder={placeholders.az}
              required={required}
            />
          )}
          {activeLanguage === 'ru' && (
            <Input
              type="textarea"
              value={values.ru}
              onChange={(e) => onChange('ru', e.target.value)}
              rows={rows}
              placeholder={placeholders.ru}
            />
          )}
          {activeLanguage === 'en' && (
            <Input
              type="textarea"
              value={values.en}
              onChange={(e) => onChange('en', e.target.value)}
              rows={rows}
              placeholder={placeholders.en}
            />
          )}
        </>
      ) : (
        <>
          {activeLanguage === 'az' && (
            <Input
              type="text"
              value={values.az}
              onChange={(e) => onChange('az', e.target.value)}
              placeholder={placeholders.az}
              required={required}
            />
          )}
          {activeLanguage === 'ru' && (
            <Input
              type="text"
              value={values.ru}
              onChange={(e) => onChange('ru', e.target.value)}
              placeholder={placeholders.ru}
            />
          )}
          {activeLanguage === 'en' && (
            <Input
              type="text"
              value={values.en}
              onChange={(e) => onChange('en', e.target.value)}
              placeholder={placeholders.en}
            />
          )}
        </>
      )}
    </div>
  );
}
