import { PropertyCategory } from '@/lib/apartments-shared';
import type { CreateListingFormData } from '../../../types';
import { Select } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface PropertyTypeSectionProps {
  selectedCategoryDisplay: string | null;
  selectedCategory: PropertyCategory | null;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  setSelectedCategory: (category: PropertyCategory) => void;
  setSelectedCategoryDisplay: (displayName: string) => void;
}

export function PropertyTypeSection({
  selectedCategoryDisplay,
  selectedCategory,
  formData,
  setFormData,
  setSelectedCategory,
  setSelectedCategoryDisplay,
}: PropertyTypeSectionProps) {
  const { t } = useI18n();
  const propertyTypeOptions = [
    { value: '', label: t('common.select') },
    { value: 'new_construction', label: t('filter.newConstruction') },
    { value: 'old_construction', label: t('filter.oldConstruction') },
    { value: 'house_garden', label: t('filter.houseGarden') },
    { value: 'office', label: t('filter.office') },
    { value: 'garage', label: t('filter.garage') },
    { value: 'object', label: t('filter.object') },
    { value: 'land', label: t('filter.land') },
  ];

  const valueToCategory = (value: string): { category: PropertyCategory; displayKey: string } | null => {
    switch (value) {
      case 'new_construction': return { category: PropertyCategory.NEW_CONSTRUCTION, displayKey: 'filter.newConstruction' };
      case 'old_construction': return { category: PropertyCategory.APARTMENTS, displayKey: 'filter.oldConstruction' };
      case 'house_garden': return { category: PropertyCategory.HOUSES, displayKey: 'filter.houseGarden' };
      case 'office': return { category: PropertyCategory.COMMERCIAL, displayKey: 'filter.office' };
      case 'garage': return { category: PropertyCategory.COMMERCIAL, displayKey: 'filter.garage' };
      case 'object': return { category: PropertyCategory.COMMERCIAL, displayKey: 'filter.object' };
      case 'land': return { category: PropertyCategory.LAND, displayKey: 'filter.land' };
      default: return null;
    }
  };

  const selectedValue = (() => {
    const keys = ['new_construction', 'old_construction', 'house_garden', 'office', 'garage', 'object', 'land'] as const;
    if (selectedCategoryDisplay && keys.includes(selectedCategoryDisplay as any)) return selectedCategoryDisplay;
    for (const key of keys) {
      const m = valueToCategory(key);
      if (m && (selectedCategory === m.category || formData.propertyCategory === m.category)) return key;
    }
    return '';
  })();

  return (
    <div>
      <Select
        label={t('filter.propertyType')}
        required
        placeholder={t('filter.selectPropertyType')}
        value={selectedValue}
        onChange={(e) => {
          const value = e.target.value;
          const mapped = valueToCategory(value);
          if (!mapped) return;
          const { category } = mapped;
          const commercialType =
            category === PropertyCategory.COMMERCIAL
              ? value === 'garage'
                ? 'garage'
                : value === 'object'
                  ? 'object'
                  : 'office'
              : undefined;

          setFormData((prev) => ({
            ...prev,
            propertyCategory: category,
            commercialType,
          }));
          setSelectedCategory(category);
          setSelectedCategoryDisplay(value);
        }}
        options={propertyTypeOptions}
      />
    </div>
  );
}
