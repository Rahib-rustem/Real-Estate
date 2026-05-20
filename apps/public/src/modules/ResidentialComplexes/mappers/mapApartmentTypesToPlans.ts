import type { ResidentialComplex } from '@/shared/libs/api';
import type { PlanItem } from '../models/plan.types';

export function mapApartmentTypesToPlans(complex: ResidentialComplex): PlanItem[] {
  return (complex.apartmentTypes || []).map((at, index) => {
    const sizeMin = typeof at.sizeMin === 'string' ? parseFloat(at.sizeMin) : (at.sizeMin || 0);
    const sizeMax = typeof at.sizeMax === 'string' ? parseFloat(at.sizeMax) : (at.sizeMax || 0);
    const area = sizeMax > 0 && sizeMin > 0 ? (sizeMin + sizeMax) / 2 : sizeMin || sizeMax || 0;
    const price = typeof at.priceMin === 'string' ? parseFloat(at.priceMin) : (at.priceMin || 0);
    const pricePerM2 = area > 0 && price > 0 ? price / area : 0;

    return {
      id: `plan-type-${index}`,
      bedrooms: at.bedrooms,
      area,
      areaMin: sizeMin,
      areaMax: sizeMax,
      price,
      pricePerM2,
      imageUrl: at.imageUrl,
      bathrooms: at.bathrooms,
      balcony: at.balcony,
      isFromApartmentType: true,
    };
  });
}
