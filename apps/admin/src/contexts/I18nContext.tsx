import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, getTranslation, t as translate, defaultLanguage, supportedLanguages } from '@apartments/shared';

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  translations: ReturnType<typeof getTranslation>;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'admin_app_language';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY) as Language;
      if (stored && supportedLanguages.includes(stored)) {
        return stored;
      }
    }
    return defaultLanguage;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    if (supportedLanguages.includes(lang)) {
      setLanguageState(lang);
    }
  };

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let text: any = getTranslation(language);

    for (const k of keys) {
      if (text && typeof text === 'object' && k in text) {
        text = text[k];
      } else {
        // Fallback to default language if key not found in current language
        text = getTranslation(defaultLanguage);
        for (const defaultK of keys) {
          if (text && typeof text === 'object' && defaultK in text) {
            text = text[defaultK];
          } else {
            // Debug: Log missing translation
            if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
              console.warn(`⚠️ Translation key not found: ${key}`, { keys, current: k, text });
            }
            return key; // Return key if not found in default language either
          }
        }
        break;
      }
    }

    if (typeof text === 'string' && params) {
      return Object.keys(params).reduce((acc, paramKey) => {
        return acc.replace(`{{${paramKey}}}`, String(params[paramKey]));
      }, text);
    }

    return typeof text === 'string' ? text : key;
  };
  const translations = getTranslation(language);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, translations }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}

