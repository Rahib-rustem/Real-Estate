'use client';

import Link from 'next/link';

interface QuickLink {
  label: string;
  href: string;
}

const quickLinks: QuickLink[] = [
  { label: 'Ana səhifə', href: '/' },
  { label: 'Mənzillər', href: '/baki/alqi-satqi/menziller' },
  { label: 'Evlər', href: '/baki/alqi-satqi/heyet-evleri' },
  { label: 'Yeni tikililər', href: '/baki/alqi-satqi/menziller/yeni-tikili' },
  { label: 'Elan yerləşdir', href: '/create' },
  { label: 'Biznes üçün', href: '/business/apply' },
];

export function FooterQuickLinks() {
  return (
    <div>
      <h3 className="font-bold text-lg mb-6 text-white relative inline-block">
        Sürətli keçidlər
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
              {link.label}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

