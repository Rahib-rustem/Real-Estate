'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { PropertyCategory } from '@/lib/apartments-shared';
import { Button } from '@/design-system';

interface PropertyType {
  label: string;
  value: PropertyCategory | null;
}

const propertyTypes: PropertyType[] = [
  { label: 'Bütün elanlar', value: null },
  { label: 'Mənzillər', value: PropertyCategory.APARTMENTS },
  { label: 'Evlər', value: PropertyCategory.HOUSES },
  { label: 'Yeni tikililər', value: PropertyCategory.NEW_CONSTRUCTION },
  { label: 'Kommersiya', value: PropertyCategory.COMMERCIAL },
  { label: 'Torpaq', value: PropertyCategory.LAND },
];

export function PropertyCategoryFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get('category');

  const handleCategoryClick = (category: PropertyCategory | null) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (category === null || category === PropertyCategory.ALL) {
      params.delete('category');
    } else {
      params.set('category', category);
    }
    
    // Reset to page 1 when changing category
    params.delete('page');
    
    router.push(`/?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {propertyTypes.map((type) => {
            const isActive = 
              (type.value === null && selectedCategory === null) ||
              (type.value !== null && selectedCategory === type.value);
            
            return (
              <Button
                key={type.label}
                variant={isActive ? 'primary' : 'outline'}
                onClick={() => handleCategoryClick(type.value)}
                className={`px-4 py-2 rounded-full font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-primary-900 text-white'
                    : 'bg-gray-100 text-primary-700 hover:bg-gray-200'
                }`}
              >
                {type.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
