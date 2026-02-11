'use client';

import { useState, useEffect } from 'react';
import { getMyPackages, getActivePackage, UserPackage } from '@/shared/libs/api';

export function useUserPackages(
  entityType?: 'residential_complex' | 'agency' | 'individual_agent',
  entityId?: string
) {
  const [packages, setPackages] = useState<UserPackage[]>([]);
  const [activePackage, setActivePackage] = useState<UserPackage | null>(null);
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
      
      const [allPackages, active] = await Promise.all([
        getMyPackages(entityType, entityId),
        getActivePackage(entityType, entityId),
      ]);
      
      setPackages(allPackages);
      setActivePackage(active);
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

  return { packages, activePackage, loading, error, refresh: loadPackages };
}
