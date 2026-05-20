'use client';

import { useMemo, useState } from 'react';
import type { ResidentialComplex } from '@/shared/libs/api';

export function useComplexDetailGallery(complex: ResidentialComplex | null) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const allImages = useMemo(() => {
    if (!complex) return [] as string[];
    return complex.coverImageUrl
      ? [complex.coverImageUrl, ...(complex.images || [])]
      : complex.images || [];
  }, [complex]);

  return { selectedImageIndex, setSelectedImageIndex, allImages };
}
