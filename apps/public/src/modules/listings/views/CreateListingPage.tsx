'use client';

import dynamic from 'next/dynamic';

const CreateListingView = dynamic(
  () => import('@/modules/listings/views/CreateListingView'),
  {
    loading: () => (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-sm p-8 space-y-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
            <div className="space-y-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
  }
);

export default function CreateListingPage() {
  return <CreateListingView />;
}
