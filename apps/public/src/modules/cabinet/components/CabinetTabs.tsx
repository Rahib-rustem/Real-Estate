import type { Dispatch, SetStateAction } from 'react';

export type CabinetTab = 'cabinet' | 'listings' | 'packages' | 'biznes' | 'profile';

interface CabinetTabsProps {
  activeTab: CabinetTab;
  setActiveTab: Dispatch<SetStateAction<CabinetTab>>;
  isAgent: boolean;
  joinRequestsCount: number;
  hasBusinessAccess?: boolean; // Has approved business application or is agent
}

export function CabinetTabs({ activeTab, setActiveTab, isAgent, joinRequestsCount, hasBusinessAccess = false }: CabinetTabsProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm mb-6">
      <div className="border-b border-gray-200">
        <nav className="flex -mb-px">
          <button
            onClick={() => setActiveTab('cabinet')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors relative ${
              activeTab === 'cabinet'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Şəxsi kabinet
            {isAgent && joinRequestsCount > 0 && (
              <span className="absolute top-2 right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {joinRequestsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('listings')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'listings'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Mənim Elanlarım
          </button>
          {hasBusinessAccess && (
            <button
              onClick={() => setActiveTab('packages')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'packages'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Paketlər
            </button>
          )}
          <button
            onClick={() => setActiveTab('biznes')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'biznes'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Biznes
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'profile'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Profil
          </button>
        </nav>
      </div>
    </div>
  );
}
