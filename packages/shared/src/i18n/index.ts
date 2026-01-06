import { az } from './translations/az.js';
import { en } from './translations/en.js';
import { ru } from './translations/ru.js';

export type Language = 'az' | 'en' | 'ru';
export type TranslationKey = string;

export const translations = {
  az,
  en,
  ru,
} as const;

export const defaultLanguage: Language = 'az';
export const supportedLanguages: Language[] = ['az', 'en', 'ru'];

export function getTranslation(lang: Language = defaultLanguage): typeof az | typeof en | typeof ru {
  return translations[lang] || translations[defaultLanguage];
}

export function t(key: string, lang: Language = defaultLanguage): string {
  const translation = getTranslation(lang);
  const keys = key.split('.');
  let value: any = translation;
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      return key; // Return key if translation not found
    }
  }
  
  return typeof value === 'string' ? value : key;
}

