import { PropertyCategory } from '@apartments/shared';

interface CategorySectionProps {
  onBack: () => void;
  onSelect: (category: PropertyCategory, displayName: string) => void;
}

export function CategorySection({ onBack, onSelect }: CategorySectionProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
      <button
        onClick={onBack}
        className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
      >
        ← Geri
      </button>
      <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
        Əmlakın növünü seçin
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <button
          onClick={() => onSelect(PropertyCategory.NEW_CONSTRUCTION, 'Yeni tikili')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🏗️</div>
          <div className="font-semibold text-gray-900">Yeni tikili</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.APARTMENTS, 'Köhnə tikili')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🏢</div>
          <div className="font-semibold text-gray-900">Köhnə tikili</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.HOUSES, 'Həyət evi/Bağ evi')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🏡</div>
          <div className="font-semibold text-gray-900">Həyət evi/Bağ evi</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.COMMERCIAL, 'Ofis')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🏢</div>
          <div className="font-semibold text-gray-900">Ofis</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.COMMERCIAL, 'Qaraj')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🚗</div>
          <div className="font-semibold text-gray-900">Qaraj</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.COMMERCIAL, 'Obyekt')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🏬</div>
          <div className="font-semibold text-gray-900">Obyekt</div>
        </button>
        <button
          onClick={() => onSelect(PropertyCategory.LAND, 'Torpaq')}
          className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-4xl mb-3">🌾</div>
          <div className="font-semibold text-gray-900">Torpaq</div>
        </button>
      </div>
    </div>
  );
}

