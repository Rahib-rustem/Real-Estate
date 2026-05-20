'use client';

import { Input, Button, Select } from '@/design-system';
import { cn } from '@/design-system/utils';
import type { ComplexesListViewModel, ComplexSortOption } from '../../hooks/useComplexesList';

interface ComplexesSearchToolbarProps {
  list: ComplexesListViewModel;
  title: string;
  t: (key: string) => string;
}

export function ComplexesSearchToolbar({ list, title, t }: ComplexesSearchToolbarProps) {
  const { searchQuery, setSearchQuery, sortBy, setSortBy } = list;

  return (
    <div className="mb-6 sm:mb-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">
        {title}
      </h1>
    
      {/* Search and Filters Container */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6">
        <div className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:gap-4">
          {/* Search Bar */}
          <div className="flex-1 min-w-0">
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('complexes.placeholder')}
              size="md"
              leftElement={
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
          </div>
    
          {/* Filters Row */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-3 sm:items-center">
            {/* Price Sort Toggle Group */}
            <div className="sm:flex-shrink-0 overflow-x-auto">
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-0.5 gap-0.5 w-full sm:w-auto h-11">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSortBy('pricePerM2')}
                  className={cn(
                    "flex-1 sm:flex-initial h-full px-4 rounded-md transition-all text-sm font-medium min-w-[100px] sm:min-w-0",
                    sortBy === 'pricePerM2'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('complexes.pricePerM2')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSortBy('totalPrice')}
                  className={cn(
                    "flex-1 sm:flex-initial h-full px-4 rounded-md transition-all text-sm font-medium min-w-[100px] sm:min-w-0",
                    sortBy === 'totalPrice'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('complexes.totalPrice')}
                </Button>
              </div>
            </div>
    
            {/* Date Sort Select */}
            <div className="sm:flex-shrink-0 sm:w-[160px]">
              <Select
                value={sortBy}
                onChange={(e) => {
                      const value = e.target.value as ComplexSortOption;
                  if (value === 'date' || value === 'pricePerM2' || value === 'totalPrice') {
                    setSortBy(value);
                  }
                }}
                size="md"
                options={[
                  { value: 'pricePerM2', label: t('complexes.pricePerM2') },
                  { value: 'totalPrice', label: t('complexes.totalPrice') },
                  { value: 'date', label: t('complexes.date') },
                ]}
                placeholder={t('complexes.sortBy')}
              />
            </div>
    
            {/* Map View Button */}
            <div className="sm:flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto h-11 px-4"
              >
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <span className="hidden sm:inline">{t('complexes.viewOnMap')}</span>
                  <span className="sm:hidden">{t('complexes.map')}</span>
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
