import { PropertyCategory } from '@apartments/shared';
import type { CreateListingFormData } from '../../../types';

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
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        Əmlakın növü <span className="text-red-500">*</span>
      </label>
      <select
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
          
          setFormData((prev) => ({
            ...prev,
            propertyCategory: category,
          }));
          setSelectedCategory(category);
          setSelectedCategoryDisplay(displayName);
        }}
        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">Seçin</option>
        <option value="Yeni tikili">Yeni tikili</option>
        <option value="Köhnə tikili">Köhnə tikili</option>
        <option value="Həyət evi/Bağ evi">Həyət evi/Bağ evi</option>
        <option value="Ofis">Ofis</option>
        <option value="Qaraj">Qaraj</option>
        <option value="Obyekt">Obyekt</option>
        <option value="Torpaq">Torpaq</option>
      </select>
    </div>
  );
}

