'use client';

import type { ResidentialComplex } from '@/shared/libs/api';
import { ComplexCard } from './ComplexCard';

interface ComplexesGridProps {
  complexes: ResidentialComplex[];
  formatPrice: (price: number) => string;
  priceNotSetLabel: string;
  emptyMessage: string;
}

export function ComplexesGrid({
  complexes,
  formatPrice,
  priceNotSetLabel,
  emptyMessage,
}: ComplexesGridProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {complexes.map((complex) => {
          const priceText = complex.priceRangeMin
            ? `${formatPrice(complex.priceRangeMin)}m-dən`
            : priceNotSetLabel;

          return <ComplexCard key={complex.id} complex={complex} priceText={priceText} />;
        })}
      </div>

      {complexes.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-500">{emptyMessage}</p>
        </div>
      )}
    </>
  );
}
