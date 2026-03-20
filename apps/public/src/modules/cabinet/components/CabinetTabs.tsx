'use client';

import type { Dispatch, SetStateAction } from 'react';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

export type CabinetTab = 'cabinet' | 'listings' | 'packages' | 'biznes' | 'profile';

interface CabinetTabsProps {
  activeTab: CabinetTab;
  setActiveTab: Dispatch<SetStateAction<CabinetTab>>;
  isAgent: boolean;
  joinRequestsCount: number;
  /** Show Packages tab only when user has business entity (agency, complex, or individual_agent). Per docs: not before business request approved. */
  hasBusinessEntity?: boolean;
}

export function CabinetTabs({ activeTab, setActiveTab, isAgent, joinRequestsCount, hasBusinessEntity = false }: CabinetTabsProps) {
  const { t } = useI18n();

  return (
    <div className="bg-white rounded-lg shadow-sm mb-6">
      <div className="border-b border-gray-200">
        <nav className="flex -mb-px" aria-label={t('cabinet.personalCabinet')}>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setActiveTab('cabinet')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors relative rounded-none ${
              activeTab === 'cabinet'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'cabinet' ? 'page' : undefined}
          >
            {t('cabinet.personalCabinet')}
            {isAgent && joinRequestsCount > 0 && (
              <span className="absolute top-2 right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {joinRequestsCount}
              </span>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setActiveTab('listings')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors rounded-none ${
              activeTab === 'listings'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'listings' ? 'page' : undefined}
          >
            {t('cabinet.myListings')}
          </Button>
          {hasBusinessEntity && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setActiveTab('packages')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors rounded-none ${
                activeTab === 'packages'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              aria-current={activeTab === 'packages' ? 'page' : undefined}
            >
              {t('cabinet.packages')}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => setActiveTab('biznes')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors rounded-none ${
              activeTab === 'biznes'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'biznes' ? 'page' : undefined}
          >
            {t('cabinet.business')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors rounded-none ${
              activeTab === 'profile'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            aria-current={activeTab === 'profile' ? 'page' : undefined}
          >
            {t('cabinet.profile')}
          </Button>
        </nav>
      </div>
    </div>
  );
}
