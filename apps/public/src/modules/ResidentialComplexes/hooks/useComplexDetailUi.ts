'use client';

import { useMemo, useState } from 'react';
import type { ResidentialComplex } from '@/shared/libs/api';
import { buildComplexMapUrls } from '../methods/buildComplexMapUrls';

export function useComplexDetailUi(complex: ResidentialComplex | null) {
  const [mapView, setMapView] = useState<'map' | 'satellite'>('map');
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const { mapUrl, satelliteMapUrl } = useMemo(
    () => buildComplexMapUrls(complex),
    [complex],
  );

  const descriptionPreview = complex?.descriptionAz
    ? complex.descriptionAz.length > 300
      ? `${complex.descriptionAz.substring(0, 300)}...`
      : complex.descriptionAz
    : '';

  const isPreviewMode =
    complex?.status !== 'active' ||
    (complex as ResidentialComplex & { entityStatus?: string })?.entityStatus !== 'active';

  const scrollToListings = () => {
    document.getElementById('listings-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleContactClick = () => {
    if (!complex?.contactPhone) return;
    if (!showPhone) {
      setShowPhone(true);
    } else {
      window.location.href = `tel:${complex.contactPhone}`;
    }
  };

  return {
    mapView,
    setMapView,
    showFullDescription,
    setShowFullDescription,
    showPhone,
    setShowPhone,
    mapUrl,
    satelliteMapUrl,
    descriptionPreview,
    isPreviewMode,
    scrollToListings,
    handleContactClick,
  };
}
