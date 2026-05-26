'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

function HomePageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="h-10 w-64 bg-gray-200 rounded animate-pulse mb-6"></div>
        <div className="h-12 w-full bg-white rounded-lg border border-gray-200 animate-pulse mb-10"></div>
        <div className="space-y-8">
          {[0, 1, 2].map((section) => (
            <div key={section} className="bg-white rounded-xl p-6 shadow-sm">
              <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-56 bg-gray-200 rounded-lg animate-pulse"></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const HomeView = dynamic(() => import('@/modules/listings/views/HomeView'), {
  loading: () => <HomePageSkeleton />,
  ssr: true,
});

export function HomeClientWrapper() {
  return (
    <Suspense fallback={<HomePageSkeleton />}>
      <HomeView />
    </Suspense>
  );
}
