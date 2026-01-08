'use client';

import { useRouter } from 'next/navigation';
import { PropertyCategory } from '@apartments/shared';

interface QuickCategoryButtonsProps {
  currentCategory?: PropertyCategory | null;
  currentBuildingType?: 'new' | 'old' | null;
  currentCommercialType?: 'office' | 'garage' | 'object' | null;
  currentCity?: string;
}

export function QuickCategoryButtons({
  currentCategory,
  currentBuildingType,
  currentCommercialType,
  currentCity,
}: QuickCategoryButtonsProps) {
  const router = useRouter();
  
  const citySlug = currentCity 
    ? currentCity.toLowerCase()
        .replace(/ı/g, 'i')
        .replace(/ə/g, 'e')
        .replace(/ö/g, 'o')
        .replace(/ü/g, 'u')
        .replace(/ğ/g, 'g')
        .replace(/ş/g, 's')
        .replace(/ç/g, 'c')
        .trim()
    : 'baki';

  const handleCategoryClick = (
    category: PropertyCategory,
    buildingType?: 'new' | 'old' | null,
    commercialType?: 'office' | 'garage' | 'object' | null
  ) => {
    let path = `/${citySlug}/alqi-satqi`;
    
    if (category === PropertyCategory.APARTMENTS) {
      if (buildingType === 'new') {
        path += '/menziller/yeni-tikili';
      } else if (buildingType === 'old') {
        path += '/menziller/kohne-tikili';
      } else {
        path += '/menziller';
      }
    } else if (category === PropertyCategory.HOUSES) {
      path += '/heyet-evleri';
    } else if (category === PropertyCategory.COMMERCIAL) {
      if (commercialType === 'office') {
        path += '/ofisler';
      } else if (commercialType === 'garage') {
        path += '/qarajlar';
      } else if (commercialType === 'object') {
        path += '/obyektler';
      } else {
        path += '/ofisler';
      }
    } else if (category === PropertyCategory.LAND) {
      path += '/torpaq';
    }
    
    router.push(path);
  };

  const categories = [
    {
      label: 'Yeni tikili',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.APARTMENTS && currentBuildingType === 'new',
      onClick: () => handleCategoryClick(PropertyCategory.APARTMENTS, 'new'),
    },
    {
      label: 'Köhnə tikili',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.APARTMENTS && currentBuildingType === 'old',
      onClick: () => handleCategoryClick(PropertyCategory.APARTMENTS, 'old'),
    },
    {
      label: 'Həyət evi/Bağ evi',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.25V4.5m5.834.166l-1.591 1.591M20.25 10.5H18M7.757 14.143l-1.59 1.59M6 10.5H3.75M4.5 19.5l1.5-1.5m13.5-13.5l1.5 1.5" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.HOUSES,
      onClick: () => handleCategoryClick(PropertyCategory.HOUSES),
    },
    {
      label: 'Ofis',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15m5.25 18V9.75a2.25 2.25 0 00-2.25-2.25h-15A2.25 2.25 0 002.25 9.75v10.5A2.25 2.25 0 004.5 22.5h15a2.25 2.25 0 002.25-2.25V9.75M4.5 7.5h15m-15 3h15" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.COMMERCIAL && currentCommercialType === 'office',
      onClick: () => handleCategoryClick(PropertyCategory.COMMERCIAL, null, 'office'),
    },
    {
      label: 'Qaraj',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m9.75 4.5v-4.875a1.5 1.5 0 011.5-1.5h3.75a1.5 1.5 0 011.5 1.5v4.875m-9.75 0V18.75m0 0H3.75m9.75-4.5v-4.875a1.5 1.5 0 011.5-1.5h3.75a1.5 1.5 0 011.5 1.5v4.875m-9.75 0V18.75m0 0H3.75m9.75 0v-4.875a1.5 1.5 0 011.5-1.5h3.75a1.5 1.5 0 011.5 1.5v4.875" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.COMMERCIAL && currentCommercialType === 'garage',
      onClick: () => handleCategoryClick(PropertyCategory.COMMERCIAL, null, 'garage'),
    },
    {
      label: 'Torpaq',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.LAND,
      onClick: () => handleCategoryClick(PropertyCategory.LAND),
    },
    {
      label: 'Obyekt',
      icon: (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.COMMERCIAL && currentCommercialType === 'object',
      onClick: () => handleCategoryClick(PropertyCategory.COMMERCIAL, null, 'object'),
    },
  ];

  return (
    <div className="bg-gradient-to-b from-white to-gray-50 border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category.label}
              onClick={category.onClick}
              className={`group flex flex-col items-center gap-2.5 px-5 py-4 rounded-2xl border-2 transition-all duration-200 min-w-[110px] ${
                category.isActive
                  ? 'bg-gradient-to-br from-primary-900 to-primary-800 text-white border-primary-900 shadow-xl scale-105 ring-2 ring-primary-200'
                  : 'bg-white text-primary-800 border-gray-200 hover:border-primary-400 hover:bg-gradient-to-br hover:from-primary-50 hover:to-white hover:shadow-lg hover:scale-105 active:scale-95'
              }`}
            >
              <div className={`transition-all duration-200 ${category.isActive ? 'text-white scale-110 drop-shadow-sm' : 'text-primary-900 group-hover:text-primary-800 group-hover:scale-110'}`}>
                {category.icon}
              </div>
              <span className={`text-xs font-bold whitespace-nowrap tracking-tight ${category.isActive ? 'text-white drop-shadow-sm' : 'text-gray-700'}`}>
                {category.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

