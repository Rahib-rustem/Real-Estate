'use client';

import { useEffect, useMemo, useState } from 'react';
import { getResidentialComplexes, type ResidentialComplex } from '@/shared/libs/api';
import { formatComplexPrice } from '../methods/formatComplexPrice';

export type ComplexSortOption = 'pricePerM2' | 'totalPrice' | 'date';

export function useComplexesList() {
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ComplexSortOption>('totalPrice');

  useEffect(() => {
    async function loadComplexes() {
      try {
        setLoading(true);
        const data = await getResidentialComplexes();
        setComplexes(data);
      } catch (error) {
        console.error('Failed to load complexes:', error);
      } finally {
        setLoading(false);
      }
    }

    loadComplexes();
  }, []);

  const filteredComplexes = useMemo(() => {
    let filtered = [...complexes];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (complex) =>
          (complex.nameAz || complex.name)?.toLowerCase().includes(query) ||
          complex.developerName?.toLowerCase().includes(query) ||
          complex.address?.toLowerCase().includes(query) ||
          complex.city?.toLowerCase().includes(query),
      );
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'pricePerM2': {
          const aPricePerM2 =
            a.priceRangeMin && a.priceRangeMax
              ? (a.priceRangeMin + a.priceRangeMax) / 2
              : a.priceRangeMin || 0;
          const bPricePerM2 =
            b.priceRangeMin && b.priceRangeMax
              ? (b.priceRangeMin + b.priceRangeMax) / 2
              : b.priceRangeMin || 0;
          return aPricePerM2 - bPricePerM2;
        }
        case 'totalPrice':
          return (a.priceRangeMin || 0) - (b.priceRangeMin || 0);
        case 'date':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });

    return filtered;
  }, [complexes, searchQuery, sortBy]);

  const formatPrice = (price: number) => formatComplexPrice(price);

  return {
    loading,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    filteredComplexes,
    formatPrice,
  };
}

export type ComplexesListViewModel = ReturnType<typeof useComplexesList>;
