'use client';

import Link from 'next/link';
import { bakuDistricts, majorCities } from '@/shared/data/footerLocations';
import { useI18n } from '@/shared/contexts/I18nContext';

interface FooterLocationsProps {
  type: 'districts' | 'cities';
}

export function FooterLocations({ type }: FooterLocationsProps) {
  const { t } = useI18n();
  const locations = type === 'districts' ? bakuDistricts : majorCities;
  const title = type === 'districts' ? t('footer.bakuDistricts') : t('footer.allAzerbaijan');
  const ariaLabel = type === 'districts' ? t('footer.bakuDistricts') : t('footer.allAzerbaijan');

  return (
    <div>
      <h3 className="font-bold text-lg mb-6 text-white relative inline-block">
        {title}
        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-green-500 to-transparent"></span>
      </h3>
      <nav className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar" aria-label={ariaLabel}>
        {locations.map((location) => (
          <Link
            key={location.slug}
            href={location.url}
            className="block text-sm text-gray-400 hover:text-white transition-all duration-200 hover:translate-x-1 group"
          >
            <span className="flex items-center gap-2">
              <span className="w-0 group-hover:w-2 h-0.5 bg-green-500 transition-all duration-200"></span>
              {location.name}
            </span>
          </Link>
        ))}
      </nav>
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </div>
  );
}

