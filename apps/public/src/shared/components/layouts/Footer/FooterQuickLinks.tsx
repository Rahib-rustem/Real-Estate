'use client';

import Link from 'next/link';
import { useI18n } from '@/shared/contexts/I18nContext';

interface QuickLink {
  labelKey: string;
  href: string;
}

const quickLinks: QuickLink[] = [
  { labelKey: 'footer.home', href: '/' },
  { labelKey: 'footer.apartments', href: '/baki/alqi-satqi/menziller' },
  { labelKey: 'footer.houses', href: '/baki/alqi-satqi/heyet-evleri' },
  { labelKey: 'footer.newConstructions', href: '/baki/alqi-satqi/menziller/yeni-tikili' },
  { labelKey: 'footer.placeListing', href: '/create' },
  { labelKey: 'footer.forBusiness', href: '/business/apply' },
];

export function FooterQuickLinks() {
  const { t } = useI18n();
  return (
    <div>
      <h3 className="font-bold text-lg mb-6 text-white relative inline-block">
        {t('footer.quickLinksTitle')}
        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-green-500 to-transparent"></span>
      </h3>
      <nav className="space-y-3" aria-label="Quick links">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="block text-sm text-gray-400 hover:text-white transition-all duration-200 hover:translate-x-1 group"
          >
            <span className="flex items-center gap-2">
              <span className="w-0 group-hover:w-2 h-0.5 bg-green-500 transition-all duration-200"></span>
              {t(link.labelKey)}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

