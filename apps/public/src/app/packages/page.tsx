'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getCurrentUser } from '@/shared/libs/api';
import { PackagesView } from '@/modules/packages';
import { Alert, Button } from '@/design-system';
// Using simple SVG icon instead of lucide-react
const ArrowLeftIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

export default function PackagesPage() {
  const router = useRouter();
  const [entityType, setEntityType] = useState<'residential_complex' | 'agency' | null>(null);
  const [entityId, setEntityId] = useState<string | null>(null);

  // Check if user is logged in
  if (typeof window !== 'undefined' && !isLoggedIn()) {
    router.push('/login');
    return null;
  }

  // Get user info to determine entity type
  const user = getCurrentUser();
  
  // For now, we'll show both types and let user select
  // In production, this would be determined by user's complex/agency
  const handleEntitySelect = (type: 'residential_complex' | 'agency', id: string) => {
    setEntityType(type);
    setEntityId(id);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeftIcon />
            Geri
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Paketlər</h1>
          <p className="text-gray-600 mt-2">
            Yaşayış kompleksi və ya agentlik üçün paket seçin və satın alın
          </p>
        </div>

        {/* Entity Selection (if not already determined) */}
        {!entityType && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Paket növünü seçin
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="h-auto p-6 flex flex-col items-start"
                onClick={() => {
                  // For now, use user ID as entity ID
                  // In production, get from user's residential complex
                  handleEntitySelect('residential_complex', user?.id || '');
                }}
              >
                <span className="text-lg font-semibold mb-2">Yaşayış Kompleksi</span>
                <span className="text-sm text-gray-600">
                  Yaşayış kompleksi üçün paketlər
                </span>
              </Button>
              <Button
                variant="outline"
                className="h-auto p-6 flex flex-col items-start"
                onClick={() => {
                  // For now, use user ID as entity ID
                  // In production, get from user's agency
                  handleEntitySelect('agency', user?.id || '');
                }}
              >
                <span className="text-lg font-semibold mb-2">Agentlik</span>
                <span className="text-sm text-gray-600">
                  Agentlik üçün paketlər
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* Packages View */}
        {entityType && entityId ? (
          <PackagesView
            entityType={entityType}
            entityId={entityId}
          />
        ) : (
          <Alert variant="info">
            Zəhmət olmasa, paket növünü seçin
          </Alert>
        )}
      </div>
    </div>
  );
}
