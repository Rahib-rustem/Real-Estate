'use client';

import { useMemo, useState } from 'react';
import type { ResidentialComplex } from '@/shared/libs/api';
import { mapApartmentTypesToPlans } from '../mappers/mapApartmentTypesToPlans';
import { paginateItems } from '../mappers/paginateItems';
import type { PlanItem, RoomFilter } from '../models/plan.types';

const ITEMS_PER_PAGE = 6;

export function useComplexDetailPlans(complex: ResidentialComplex | null) {
  const [planFilter, setPlanFilter] = useState<RoomFilter>('all');
  const [planPage, setPlanPage] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);

  const allPlans = useMemo(
    () => (complex ? mapApartmentTypesToPlans(complex) : []),
    [complex],
  );

  const plansByRooms = useMemo(
    () => ({
      '1': allPlans.filter((p) => p.bedrooms === 1),
      '2': allPlans.filter((p) => p.bedrooms === 2),
      '3': allPlans.filter((p) => p.bedrooms === 3),
      '4': allPlans.filter((p) => p.bedrooms === 4),
      '5': allPlans.filter((p) => p.bedrooms === 5),
      '6': allPlans.filter((p) => p.bedrooms === 6),
    }),
    [allPlans],
  );

  const filteredPlans = useMemo(
    () => (planFilter === 'all' ? allPlans : plansByRooms[planFilter] || []),
    [allPlans, planFilter, plansByRooms],
  );

  const { items: paginatedPlans, totalPages: planTotalPages } = useMemo(
    () => paginateItems(filteredPlans, planPage, ITEMS_PER_PAGE),
    [filteredPlans, planPage],
  );

  const availablePlanRoomTypes = useMemo(
    () =>
      [...new Set(complex?.apartmentTypes?.map((at) => at.bedrooms).filter((r) => r !== undefined && r > 0) || [])].sort(
        (a, b) => a - b,
      ),
    [complex],
  );

  const getMinPriceForPlanRooms = (rooms: number) => {
    const planType = complex?.apartmentTypes?.find((at) => at.bedrooms === rooms);
    if (planType?.priceMin) {
      const price =
        typeof planType.priceMin === 'string' ? parseFloat(planType.priceMin) : planType.priceMin;
      return isNaN(price) ? null : price;
    }
    return null;
  };

  return {
    planFilter,
    setPlanFilter,
    planPage,
    setPlanPage,
    selectedPlan,
    setSelectedPlan,
    allPlans,
    filteredPlans,
    paginatedPlans,
    planTotalPages,
    availablePlanRoomTypes,
    getMinPriceForPlanRooms,
  };
}
