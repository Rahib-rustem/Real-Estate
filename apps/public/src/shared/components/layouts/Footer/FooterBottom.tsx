'use client';

import { LanguageSwitcher } from '../LanguageSwitcher';
import { useI18n } from '@/shared/contexts/I18nContext';

const currentYear = new Date().getFullYear();

export function FooterBottom() {
  const { t } = useI18n();
  return (
    <div className="border-t border-gray-800/50 pt-8 pb-8">
      {/* Legal Disclaimer */}
      <div className="mb-6 text-sm text-gray-400 text-center max-w-4xl mx-auto leading-relaxed">
        <p className="opacity-80">
          {t('footer.legalDisclaimer')}
        </p>
      </div>
      
      {/* Copyright & Language Switcher */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-sm">
        <div className="text-center space-y-2">
          <p className="text-gray-400">
            &copy; {currentYear} {t('footer.copyright')}
          </p>
          <p className="text-gray-500 text-xs">VÖEN: [YOUR_TAX_ID]</p>
        </div>
        
        {/* Language Switcher */}
        <div className="flex items-center gap-3 px-4 py-2 bg-gray-800/50 rounded-lg border border-gray-700/50">
          <span className="text-gray-400 text-xs font-medium uppercase tracking-wider">{t('footer.language')}</span>
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}

