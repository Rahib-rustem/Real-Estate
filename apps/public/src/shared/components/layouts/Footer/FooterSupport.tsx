'use client';

import Link from 'next/link';
import { useI18n } from '@/shared/contexts/I18nContext';

interface SupportLink {
  labelKey: string;
  href: string;
  highlight?: boolean;
}

const supportLinks: SupportLink[] = [
  { labelKey: 'footer.contact', href: '/contact' },
  { labelKey: 'footer.faq', href: '/faq' },
  { labelKey: 'footer.termsOfUse', href: '/terms' },
  { labelKey: 'footer.privacyPolicy', href: '/privacy' },
  { labelKey: 'footer.aboutUs', href: '/about' },
  { labelKey: 'footer.sitemap', href: '/sitemap' },
  { labelKey: 'footer.placeAd', href: '/advertise', highlight: true },
];

export function FooterSupport() {
  const { t } = useI18n();
  return (
    <div>
      <h3 className="font-bold text-lg mb-6 text-white relative inline-block">
        {t('footer.support')}
        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-green-500 to-transparent"></span>
      </h3>
      <nav className="space-y-3" aria-label="Support links">
        {supportLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`block text-sm transition-all duration-200 hover:translate-x-1 group ${
              link.highlight
                ? 'text-green-400 hover:text-green-300 font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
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

