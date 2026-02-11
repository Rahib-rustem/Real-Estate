import { PropertyCategory } from '@/lib/apartments-shared';
import type { CreateListingFormData } from '../../../types';
import { Select } from '@/design-system';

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
  const propertyTypeOptions = [
    { value: '', label: 'Seçin' },
    { value: 'Yeni tikili', label: 'Yeni tikili' },
    { value: 'Köhnə tikili', label: 'Köhnə tikili' },
    { value: 'Həyət evi/Bağ evi', label: 'Həyət evi/Bağ evi' },
    { value: 'Ofis', label: 'Ofis' },
    { value: 'Qaraj', label: 'Qaraj' },
    { value: 'Obyekt', label: 'Obyekt' },
    { value: 'Torpaq', label: 'Torpaq' },
  ];

  return (
    <div>
      <Select
        label="Əmlakın növü"
        required
        placeholder="Əmlak növünü seçin"
        value={selectedCategoryDisplay || formData.propertyCategory || selectedCategory || ''}
        onChange={(e) => {
          const value = e.target.value;
          // Map display names back to categories
          let category: PropertyCategory;
          let displayName: string;
          
          if (value === 'Yeni tikili') {
            category = PropertyCategory.NEW_CONSTRUCTION;
            displayName = 'Yeni tikili';
          } else if (value === 'Köhnə tikili') {
            category = PropertyCategory.APARTMENTS;
            displayName = 'Köhnə tikili';
          } else if (value === 'Həyət evi/Bağ evi') {
            category = PropertyCategory.HOUSES;
            displayName = 'Həyət evi/Bağ evi';
          } else if (value === 'Ofis') {
            category = PropertyCategory.COMMERCIAL;
            displayName = 'Ofis';
          } else if (value === 'Qaraj') {
            category = PropertyCategory.COMMERCIAL;
            displayName = 'Qaraj';
          } else if (value === 'Obyekt') {
            category = PropertyCategory.COMMERCIAL;
            displayName = 'Obyekt';
          } else if (value === 'Torpaq') {
            category = PropertyCategory.LAND;
            displayName = 'Torpaq';
          } else {
            return;
          }
          
          const commercialType =
            category === PropertyCategory.COMMERCIAL
              ? displayName === 'Qaraj'
                ? 'garage'
                : displayName === 'Obyekt'
                  ? 'object'
                  : 'office'
              : undefined;

          setFormData((prev) => ({
            ...prev,
            propertyCategory: category,
            commercialType,
          }));
          setSelectedCategory(category);
          setSelectedCategoryDisplay(displayName);
        }}
        options={propertyTypeOptions}
      />
    </div>
  );
}
