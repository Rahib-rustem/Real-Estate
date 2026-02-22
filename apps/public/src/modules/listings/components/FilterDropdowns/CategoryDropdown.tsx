'use client';

import { PropertyCategory } from '@/lib/apartments-shared';
import { ChevronDownIcon } from '@/shared/components/layouts/HeaderIcons';
import { FilterState } from '../../types';
import { filterDropdownTrigger, filterDropdownPanel } from './filterDesignTokens';
import { PROPERTY_CATEGORY_OPTIONS } from '../../constants';

interface CategoryDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  showCategory: boolean;
  setShowCategory: (value: boolean) => void;
  setShowListingType: (value: boolean) => void;
  setShowRooms: (value: boolean) => void;
  setShowPrice: (value: boolean) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null) => void;
}

export const CategoryDropdown = ({
  filter,
  setFilter,
  listingTypeFilter,
  showCategory,
  setShowCategory,
  setShowListingType,
  setShowRooms,
  setShowPrice,
  updateUrl,
}: CategoryDropdownProps) => {
  const getCategoryLabel = () => {
    // bina.az style: Mənzil is main, Yeni tikili and Köhnə tikili are sub-items
    if (filter.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) return 'Yeni tikili';
    if (filter.propertyCategory === PropertyCategory.APARTMENTS) return 'Köhnə tikili';
    if (filter.propertyCategory === PropertyCategory.HOUSES) return 'Həyət evi/bağ evi';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'office') return 'Ofis';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'garage') return 'Qaraj';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'object') return 'Obyekt';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL) return 'Ofis';
    if (filter.propertyCategory === PropertyCategory.LAND) return 'Torpaq';

    // Default: Mənzil (shows both old and new apartments)
    return 'Mənzil';
  };

  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowCategory(!showCategory);
          setShowListingType(false);
          setShowRooms(false);
          setShowPrice(false);
        }}
        className={filterDropdownTrigger}
      >
        <span className="truncate">{getCategoryLabel()}</span>
        <span className={`ml-2 flex-shrink-0 text-gray-500 transition-transform duration-200 ${showCategory ? 'rotate-180' : ''}`}>
          <ChevronDownIcon />
        </span>
      </button>
      {showCategory && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowCategory(false)}
          />
          <div className={`${filterDropdownPanel} w-64 left-0 p-3`}>
            {PROPERTY_CATEGORY_OPTIONS.map((item) => {
              // Check if this option is selected
              // bina.az style: Mənzil is main, Yeni tikili and Köhnə tikili are sub-items
              let isSelected = false;
              const isSub = 'isSub' in item && item.isSub;
              const isParent = 'isParent' in item && item.isParent;
              
              if (item.value === null) {
                // "Mənzil" is selected when propertyCategory is null (default)
                isSelected = filter.propertyCategory === null;
              } else if (item.value === PropertyCategory.COMMERCIAL) {
                isSelected = filter.propertyCategory === item.value && filter.commercialType === item.commercialType;
              } else {
                isSelected = filter.propertyCategory === item.value;
              }

              return (
                <button
                  key={`${item.label}-${item.value || 'null'}-${item.commercialType || ''}`}
                  onClick={() => {
                    // bina.az style: Mənzil (null) shows both, sub-items show specific categories
                    const newFilter: FilterState = {
                      ...filter,
                      propertyCategory: item.value as PropertyCategory | null, // null for "Mənzil", specific category for others
                      commercialType: item.commercialType,
                      buildingType: null, // Remove buildingType - not needed with bina.az style
                      officeType: null,
                    };
                    console.log('[CategoryDropdown] Selected category:', item.label, {
                      propertyCategory: newFilter.propertyCategory,
                      commercialType: newFilter.commercialType,
                      itemValue: item.value,
                      itemCommercialType: item.commercialType
                    });
                    setFilter(() => newFilter);
                    setShowCategory(false);
                    // Update URL immediately when category is selected
                    updateUrl(newFilter, listingTypeFilter);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                    isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                  } ${isSub ? 'pl-8' : ''}`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    isSelected ? 'border-primary-900' : 'border-gray-300'
                  }`}>
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-primary-900" />
                    )}
                  </div>
                  {isSub && <span className="text-gray-400 text-xs">•</span>}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

