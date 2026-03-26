'use client';

import { PropertyCategory } from '@/lib/apartments-shared';
import { Button } from '@/design-system';
import { ChevronDownIcon } from '@/shared/components/layouts/HeaderIcons';
import { useI18n } from '@/shared/contexts/I18nContext';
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
  const { t } = useI18n();
  const getCategoryLabel = () => {
    if (filter.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) return t('filter.newConstruction');
    if (filter.propertyCategory === PropertyCategory.APARTMENTS) return t('filter.oldConstruction');
    if (filter.propertyCategory === PropertyCategory.HOUSES) return t('filter.houseGarden');
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'office') return t('filter.office');
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'garage') return t('filter.garage');
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'object') return t('filter.object');
    if (filter.propertyCategory === PropertyCategory.COMMERCIAL) return t('filter.office');
    if (filter.propertyCategory === PropertyCategory.LAND) return t('filter.land');
    return t('filter.apartment');
  };

  return (
    <div className="relative z-[120]">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setShowCategory(!showCategory);
          setShowListingType(false);
          setShowRooms(false);
          setShowPrice(false);
        }}
        className={filterDropdownTrigger}
        rightIcon={
          <span className={`text-gray-500 transition-transform duration-200 ${showCategory ? 'rotate-180' : ''}`}>
            <ChevronDownIcon />
          </span>
        }
      >
        <span className="truncate">{getCategoryLabel()}</span>
      </Button>
      {showCategory && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowCategory(false)}
          />
          <div className={`${filterDropdownPanel} w-64 left-0 p-2 flex flex-col`}>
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
                <Button
                  key={`${item.label}-${item.value || 'null'}-${item.commercialType || ''}`}
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    // bina.az style: Mənzil (null) shows both, sub-items show specific categories
                    const newFilter: FilterState = {
                      ...filter,
                      propertyCategory: item.value as PropertyCategory | null, // null for "Mənzil", specific category for others
                      commercialType: item.commercialType,
                      buildingType: null, // Remove buildingType - not needed with bina.az style
                      officeType: null,
                    };
                    setFilter(() => newFilter);
                    setShowCategory(false);
                    updateUrl(newFilter, listingTypeFilter);
                  }}
                  className={`w-full justify-start text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                    isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                  } ${isSub ? 'pl-8' : ''} [&>span]:flex [&>span]:items-center [&>span]:gap-2 [&>span]:w-full [&>span]:min-w-0 [&>span]:justify-start`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    isSelected ? 'border-primary-900' : 'border-gray-300'
                  }`}>
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-primary-900" />
                    )}
                  </div>
                  <span className="truncate">{t(item.labelKey)}</span>
                </Button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

