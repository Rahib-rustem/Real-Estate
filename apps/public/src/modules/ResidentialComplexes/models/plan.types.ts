export type PlanItem = {
  id: string;
  bedrooms: number;
  area: number;
  areaMin?: number;
  areaMax?: number;
  price: number;
  pricePerM2: number;
  imageUrl?: string;
  repairType?: string;
  bathrooms?: number;
  balcony?: number;
  isFromApartmentType?: boolean;
};

export type RoomFilter = 'all' | '1' | '2' | '3' | '4' | '5' | '6';
