import { ListingType } from '@apartments/shared';

interface ListingTypeSectionProps {
  onSelect: (type: ListingType) => void;
}

export function ListingTypeSection({ onSelect }: ListingTypeSectionProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
      <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
        Yeni elan
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <button
          onClick={() => onSelect(ListingType.SALE)}
          className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-5xl mb-4">🔑</div>
          <div className="font-bold text-xl text-gray-900">Satıram</div>
          <div className="text-sm text-gray-600 mt-2">Əmlakı satıram</div>
        </button>
        <button
          onClick={() => onSelect(ListingType.RENT)}
          className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-5xl mb-4">🏠</div>
          <div className="font-bold text-xl text-gray-900">Kirayə verirəm</div>
          <div className="text-sm text-gray-600 mt-2">Əmlakı icarəyə verirəm</div>
        </button>
      </div>
    </div>
  );
}

