import type { OwnerType } from '../../../types';

interface OwnerTypeSectionProps {
  onBack: () => void;
  onSelect: (type: OwnerType) => void;
}

export function OwnerTypeSection({ onBack, onSelect }: OwnerTypeSectionProps) {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
      <button
        onClick={onBack}
        className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
      >
        ← Geri
      </button>
      <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
        Elanın sahibi
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <button
          onClick={() => onSelect('owner')}
          className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-5xl mb-4">👤</div>
          <div className="font-bold text-xl text-gray-900">Elanın sahibi</div>
          <div className="text-sm text-gray-600 mt-2">Mən əmlakın sahibiyəm</div>
        </button>
        <button
          onClick={() => onSelect('agent')}
          className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
        >
          <div className="text-5xl mb-4">🤝</div>
          <div className="font-bold text-xl text-gray-900">Mən vasitəçiyəm</div>
          <div className="text-sm text-gray-600 mt-2">Mən vasitəçiyəm</div>
        </button>
      </div>
    </div>
  );
}

