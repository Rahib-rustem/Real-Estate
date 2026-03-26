'use client';

import Link from 'next/link';
import { SocialMediaLinks } from './SocialMediaLinks';
import { useI18n } from '@/shared/contexts/I18nContext';

export function FooterCompanyInfo() {
  const { t } = useI18n();
  return (
    <div className="col-span-1 md:col-span-2 lg:col-span-2 space-y-6">
      {/* Logo */}
      <Link 
        href="/" 
        className="inline-flex items-center space-x-3 group transition-transform duration-200 hover:scale-105"
      >
        <div className="w-12 h-12 bg-gradient-to-br from-white to-gray-100 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:rotate-3">
          <svg className="w-7 h-7 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <span className="text-2xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
          {t('footer.siteName')}
        </span>
      </Link>

      {/* Description */}
      <p className="text-gray-400 text-sm leading-relaxed max-w-md">
        {t('footer.siteDescription')}
      </p>

      {/* Social Media Links */}
      <SocialMediaLinks />
    </div>
  );
}

