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
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.APARTMENTS && currentBuildingType === 'new',
      onClick: () => handleCategoryClick(PropertyCategory.APARTMENTS, 'new'),
    },
    {
      label: 'Köhnə tikili',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.APARTMENTS && currentBuildingType === 'old',
      onClick: () => handleCategoryClick(PropertyCategory.APARTMENTS, 'old'),
    },
    {
      label: 'Həyət evi/Bağ evi',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.HOUSES,
      onClick: () => handleCategoryClick(PropertyCategory.HOUSES),
    },
    {
      label: 'Ofis',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.COMMERCIAL && currentCommercialType === 'office',
      onClick: () => handleCategoryClick(PropertyCategory.COMMERCIAL, null, 'office'),
    },
    {
      label: 'Qaraj',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.COMMERCIAL && currentCommercialType === 'garage',
      onClick: () => handleCategoryClick(PropertyCategory.COMMERCIAL, null, 'garage'),
    },
    {
      label: 'Torpaq',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      isActive: currentCategory === PropertyCategory.LAND,
      onClick: () => handleCategoryClick(PropertyCategory.LAND),
    },
    {
      label: 'Obyekt',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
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
              className={`group flex flex-col items-center gap-2.5 px-5 py-3.5 rounded-2xl border-2 transition-all duration-200 min-w-[100px] ${
                category.isActive
                  ? 'bg-gradient-to-br from-primary-900 to-primary-800 text-white border-primary-900 shadow-lg scale-105'
                  : 'bg-white text-primary-800 border-gray-200 hover:border-primary-400 hover:bg-primary-50 hover:shadow-md hover:scale-105 active:scale-95'
              }`}
            >
              <div className={`transition-transform duration-200 ${category.isActive ? 'text-white scale-110' : 'text-primary-900 group-hover:text-primary-800 group-hover:scale-110'}`}>
                {category.icon}
              </div>
              <span className={`text-xs font-bold whitespace-nowrap tracking-tight ${category.isActive ? 'text-white' : 'text-gray-700'}`}>
                {category.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

