'use client';

import { useState, useEffect } from 'react';
import { getPackages, Package } from '@/shared/libs/api';

export function usePackages(type?: 'residential_complex' | 'agency') {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadPackages() {
      try {
        setLoading(true);
        setError(null);
        const data = await getPackages(type);
        setPackages(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load packages');
        console.error('Error loading packages:', err);
      } finally {
        setLoading(false);
      }
    }

    loadPackages();
  }, [type]);

  return { packages, loading, error };
}
