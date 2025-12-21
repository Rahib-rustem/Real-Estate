'use client';

import { PropertyCategory } from '@apartments/shared';
import { FilterState } from '../../types';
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
    if (filter.buildingType === 'new') return 'Yeni tikili';
    if (filter.buildingType === 'old') return 'Köhnə tikili';
    if (filter.propertyCategory === PropertyCategory.HOUSES) return 'Həyət evi/bağ evi';
    if (filter.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) return 'Yeni tikili';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'office') return 'Ofis';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'garage') return 'Qaraj';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'object') return 'Obyekt';
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL) return 'Ofis';
    if (filter.propertyCategory === PropertyCategory.LAND) return 'Torpaq';
    return 'Mənzil';
  };

  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowCategory((v) => !v);
          setShowListingType(false);
          setShowRooms(false);
          setShowPrice(false);
        }}
        className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
      >
        {getCategoryLabel()}
        <span className={`text-gray-500 transition-transform ${showCategory ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {showCategory && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowCategory(false)}
          />
          <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 w-64 z-[120] p-3">
            {PROPERTY_CATEGORY_OPTIONS.map((item) => {
              const isSelected = filter.propertyCategory === item.value &&
                (item.isMain
                  ? (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType)
                  : (item.isSub && filter.buildingType === (item.label === 'Yeni tikili' ? 'new' : 'old')));
              return (
                <button
                  key={`${item.label}-${item.value}`}
                  onClick={() => {
                    let newFilter: FilterState;
                    if (item.isSub) {
                      newFilter = {
                        ...filter,
                        propertyCategory: PropertyCategory.APARTMENTS,
                        buildingType: item.label === 'Yeni tikili' ? 'new' : 'old',
                        commercialType: null,
                        officeType: null,
                      };
                    } else {
                      newFilter = {
                        ...filter,
                        propertyCategory: item.value,
                        commercialType: item.commercialType,
                        buildingType: null,
                        officeType: null,
                      };
                    }
                    setFilter(newFilter);
                    setShowCategory(false);
                    updateUrl(newFilter, listingTypeFilter);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                    isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    isSelected ? 'border-primary-900' : 'border-gray-300'
                  }`}>
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-primary-900" />
                    )}
                  </div>
                  {item.isSub && <span className="text-gray-400 text-xs">•</span>}
                  <span className={item.isSub ? 'pl-2' : ''}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

