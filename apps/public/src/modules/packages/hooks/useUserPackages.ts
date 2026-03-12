'use client';

import { useState, useEffect } from 'react';
import { getMyPackages, getCurrentPackage, UserPackage } from '@/shared/libs/api';

export function useUserPackages(
  entityType?: 'residential_complex' | 'agency' | 'individual_agent',
  entityId?: string
) {
  const [packages, setPackages] = useState<UserPackage[]>([]);
  const [currentPackage, setCurrentPackage] = useState<UserPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPackages = async () => {
    if (!entityType || !entityId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      // getCurrentPackage returns active OR pending - correct for cabinet display
      const [allPackages, current] = await Promise.all([
        getMyPackages(entityType, entityId),
        getCurrentPackage(entityType, entityId),
      ]);

      setPackages(allPackages);
      setCurrentPackage(current);
    } catch (err: any) {
      setError(err.message || 'Failed to load packages');
      console.error('Error loading user packages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPackages();
  }, [entityType, entityId]);

  return { packages, activePackage: currentPackage, loading, error, refresh: loadPackages };
}
