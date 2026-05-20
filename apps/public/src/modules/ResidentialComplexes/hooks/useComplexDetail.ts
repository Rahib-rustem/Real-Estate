'use client';

import { useCallback } from 'react';
import type { ListingResponse } from '@/lib/apartments-shared';
import type { ResidentialComplex } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';
import {
  formatComplexPrice,
  formatComplexPriceWithDecimal,
} from '../methods/formatComplexPrice';
import { getRepairTypeLabel } from '../methods/getRepairTypeLabel';
import { maskPhoneNumber } from '../methods/maskPhoneNumber';
import type { PlanItem } from '../models/plan.types';
import { useComplexDetailData } from './useComplexDetailData';
import { useComplexDetailGallery } from './useComplexDetailGallery';
import { useComplexDetailListings } from './useComplexDetailListings';
import { useComplexDetailPlans } from './useComplexDetailPlans';
import { useComplexDetailUi } from './useComplexDetailUi';

export interface UseComplexDetailOptions {
  initialComplex?: ResidentialComplex | null;
  initialListings?: ListingResponse[];
}

/** Facade: composes focused hooks; keeps flat return for detail components. */
export function useComplexDetail(options: UseComplexDetailOptions = {}) {
  const { t } = useI18n();
  const { complex, listings, loading } = useComplexDetailData(options);
  const gallery = useComplexDetailGallery(complex);
  const plans = useComplexDetailPlans(complex);
  const listingsState = useComplexDetailListings(listings);
  const ui = useComplexDetailUi(complex);

  const getRepairTypeText = useCallback(
    (listing?: ListingResponse, planItem?: PlanItem) =>
      getRepairTypeLabel(t, complex?.finishType, listing, planItem),
    [t, complex?.finishType],
  );

  return {
    t,
    complex,
    listings,
    loading,
    formatPrice: formatComplexPrice,
    formatPriceWithDecimal: formatComplexPriceWithDecimal,
    getRepairTypeText,
    maskPhoneNumber,
    ...gallery,
    ...plans,
    ...listingsState,
    ...ui,
  };
}

export type ComplexDetailViewModel = ReturnType<typeof useComplexDetail>;
