import {
  getResidentialComplex,
  getResidentialComplexListings,
} from '@/shared/libs/api';
import type { ResidentialComplex } from '@/shared/libs/api';
import type { ListingResponse } from '@/lib/apartments-shared';

export interface ComplexDetailData {
  complex: ResidentialComplex | null;
  listings: ListingResponse[];
}

export async function fetchComplexDetailData(id: string): Promise<ComplexDetailData> {
  try {
    const [complexData, listingsResponse] = await Promise.all([
      getResidentialComplex(id),
      getResidentialComplexListings(id),
    ]);
    return {
      complex: complexData,
      listings: listingsResponse?.data || [],
    };
  } catch {
    return { complex: null, listings: [] };
  }
}
