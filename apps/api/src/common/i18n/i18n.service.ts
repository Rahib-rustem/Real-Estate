import { Injectable } from '@nestjs/common';
import { Language, getTranslation, t as translate, defaultLanguage } from '@apartments/shared';

@Injectable()
export class I18nService {
  private getLanguageFromHeader(acceptLanguage?: string): Language {
    if (!acceptLanguage) return defaultLanguage;
    
    // Parse Accept-Language header
    const languages = acceptLanguage
      .split(',')
      .map((lang) => {
        const [code, q = '1'] = lang.trim().split(';q=');
        return { code: code.toLowerCase().substring(0, 2), quality: parseFloat(q) };
      })
      .sort((a, b) => b.quality - a.quality);

    // Check for supported languages
    for (const { code } of languages) {
      if (code === 'az') return 'az';
      if (code === 'en') return 'en';
      if (code === 'ru') return 'ru';
    }

    return defaultLanguage;
  }

  translate(key: string, acceptLanguage?: string): string {
    const language = this.getLanguageFromHeader(acceptLanguage);
    return translate(key, language);
  }

  getTranslation(language?: Language) {
    return getTranslation(language || defaultLanguage);
  }
}

