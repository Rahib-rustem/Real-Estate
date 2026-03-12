'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getMyBusinessApplications } from '@/shared/libs/api';
import { PackagesView, PackagesAndPromotionsView } from '@/modules/packages';
import { Alert, Button, Loading } from '@/design-system';
import Link from 'next/link';

// Using simple SVG icon instead of lucide-react
const ArrowLeftIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

export default function PackagesPage() {
  const router = useRouter();
  const [entityType, setEntityType] = useState<'residential_complex' | 'agency' | 'individual_agent' | null>(null);
  const [entityId, setEntityId] = useState<string | null>(null);
  const [entityName, setEntityName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasNoEntity, setHasNoEntity] = useState(false);

  // Check if user is logged in and fetch their entity (same logic as cabinet)
  useEffect(() => {
    async function loadUserEntity() {
      if (typeof window === 'undefined') return;

      if (!isLoggedIn()) {
        router.push('/login');
        return;
      }

      try {
        setLoading(true);

        // Per BUSINESS_FLOWS: packages ONLY when user sent business request AND admin approved
        // Source of truth: getMyBusinessApplications — approved application only
        const applications = await getMyBusinessApplications().catch(() => []);
        const approved = applications.find((app) => app.status === 'approved');

        if (approved?.entityId && approved?.serviceType) {
          const entityType =
            approved.serviceType === 'agency'
              ? 'agency'
              : approved.serviceType === 'residential_complex'
                ? 'residential_complex'
                : 'individual_agent';
          setEntityType(entityType);
          setEntityId(approved.entityId);
          setEntityName(
            approved.serviceType === 'individual_agent'
              ? 'Fərdi agent'
              : approved.companyName || (entityType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi'),
          );
          setLoading(false);
          return;
        }

        // User has no approved business application
        setHasNoEntity(true);
      } catch (error) {
        console.error('Error loading user entity:', error);
        setHasNoEntity(true);
      } finally {
        setLoading(false);
      }
    }

    loadUserEntity();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loading />
      </div>
    );
  }

  // User has no agency or complex
  if (hasNoEntity) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2"
          >
            <ArrowLeftIcon />
            Geri
          </Button>

          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Biznes müraciətiniz yoxdur</h1>
            <p className="text-gray-600 mb-6">
              Paket almaq üçün əvvəlcə agentlik, yaşayış kompleksi və ya fərdi agent üçün müraciət etməlisiniz.
            </p>
            <Link href="/business/apply">
              <Button variant="primary">
                Biznes üçün müraciət et
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
          {entityName && (
            <p className="text-gray-600 mt-2">
              {entityType === 'agency'
                ? 'Agentlik'
                : entityType === 'individual_agent'
                  ? 'Fərdi agent'
                  : 'Yaşayış Kompleksi'}: <strong>{entityName}</strong>
            </p>
          )}
        </div>

        {/* Packages View - use PackagesAndPromotionsView for individual_agent (has quota display) */}
        {entityType && entityId ? (
          entityType === 'individual_agent' ? (
            <PackagesAndPromotionsView
              entityType={entityType}
              entityId={entityId}
            />
          ) : (
            <PackagesView
              entityType={entityType}
              entityId={entityId}
              entityName={entityName || undefined}
            />
          )
        ) : (
          <Alert variant="error">
            Xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.
          </Alert>
        )}
      </div>
    </div>
  );
}
