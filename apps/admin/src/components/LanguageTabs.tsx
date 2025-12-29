import { ReactNode } from 'react';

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
        <button
          key={lang}
          type="button"
          onClick={() => onLanguageChange(lang)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
            activeLanguage === lang
              ? accentColors[accentColor]
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          {languageLabels[lang]}
          {hasContent(lang) && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full"></span>
          )}
        </button>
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
            <textarea
              value={values.az}
              onChange={(e) => onChange('az', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
              rows={rows}
              placeholder={placeholders.az}
              required={required}
            />
          )}
          {activeLanguage === 'ru' && (
            <textarea
              value={values.ru}
              onChange={(e) => onChange('ru', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
              rows={rows}
              placeholder={placeholders.ru}
            />
          )}
          {activeLanguage === 'en' && (
            <textarea
              value={values.en}
              onChange={(e) => onChange('en', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
              rows={rows}
              placeholder={placeholders.en}
            />
          )}
        </>
      ) : (
        <>
          {activeLanguage === 'az' && (
            <input
              type="text"
              value={values.az}
              onChange={(e) => onChange('az', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder={placeholders.az}
              required={required}
            />
          )}
          {activeLanguage === 'ru' && (
            <input
              type="text"
              value={values.ru}
              onChange={(e) => onChange('ru', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder={placeholders.ru}
            />
          )}
          {activeLanguage === 'en' && (
            <input
              type="text"
              value={values.en}
              onChange={(e) => onChange('en', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder={placeholders.en}
            />
          )}
        </>
      )}
    </div>
  );
}
