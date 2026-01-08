'use client';

import Link from 'next/link';

interface SupportLink {
  label: string;
  href: string;
  highlight?: boolean;
}

const supportLinks: SupportLink[] = [
  { label: 'Əlaqə', href: '/contact' },
  { label: 'FAQ', href: '/faq' },
  { label: 'İstifadə qaydaları', href: '/terms' },
  { label: 'Məxfilik siyasəti', href: '/privacy' },
  { label: 'Haqqımızda', href: '/about' },
  { label: 'Saytın xəritəsi', href: '/sitemap' },
  { label: 'Reklam yerləşdirin', href: '/advertise', highlight: true },
];

export function FooterSupport() {
  return (
    <div>
      <h3 className="font-bold text-lg mb-6 text-white relative inline-block">
        Dəstək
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
              {link.label}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

