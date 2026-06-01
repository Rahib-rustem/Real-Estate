

// Domain types colocated with this RTK slice
export interface ApartmentType {
  bedrooms: number;
  sizeMin?: number;
  sizeMax?: number;
  priceMin?: number;
  priceMax?: number;
  imageUrl?: string;
  bathrooms?: number;
  balcony?: number;
}

export interface FinancingOption {
  available: boolean;
  downPaymentPercent?: number;
  durationMonths?: number;
  interestRate?: number;
  description?: string;
}

export interface ResidentialComplex {
  id: string;
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
  isFeatured?: boolean;
  listingCount?: number;
  entityStatus?: string;
  ownerId?: string;
}

export interface CreateResidentialComplexDto {
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: string;
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
}

export type UpdateResidentialComplexDto = Partial<CreateResidentialComplexDto>;
