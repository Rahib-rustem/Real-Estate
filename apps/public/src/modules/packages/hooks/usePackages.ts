'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getPackages,
  getPackageUpgradeOptions,
  upgradePackage,
  Package,
  PackageUpgradeOptions,
  UserPackage,
} from '@/shared/libs/api';

export function usePackages(type?: 'residential_complex' | 'agency' | 'individual_agent') {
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

export function usePackageUpgrade(currentPackageId?: string) {
  const [upgradeOptions, setUpgradeOptions] = useState<PackageUpgradeOptions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  const fetchUpgradeOptions = useCallback(async () => {
    if (!currentPackageId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getPackageUpgradeOptions(currentPackageId);
      setUpgradeOptions(data);
    } catch (err: any) {
      setError(err.message || 'Yüksəltmə variantları yüklənə bilmədi');
      console.error('Error loading upgrade options:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPackageId]);

  useEffect(() => {
    if (currentPackageId) {
      fetchUpgradeOptions();
    }
  }, [currentPackageId, fetchUpgradeOptions]);

  const performUpgrade = useCallback(async (newPackageId: string): Promise<UserPackage> => {
    if (!currentPackageId) {
      throw new Error('No current package selected');
    }

    try {
      setUpgrading(true);
      setError(null);
      const result = await upgradePackage(currentPackageId, newPackageId);
      return result;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Paket yüksəldilə bilmədi';
      setError(msg);
      throw new Error(msg);
    } finally {
      setUpgrading(false);
    }
  }, [currentPackageId]);

  return {
    upgradeOptions,
    loading,
    error,
    upgrading,
    refresh: fetchUpgradeOptions,
    performUpgrade,
  };
}
