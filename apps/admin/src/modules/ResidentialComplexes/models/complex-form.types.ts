import type { ImageItem } from "@/shared/components/ImageUpload";
import type { ResidentialComplex } from "@/api/residentialApi";

export interface ComplexFormData {
  name: string;
  nameAz: string;
  nameRu: string;
  description: string;
  descriptionAz: string;
  descriptionRu: string;
  developerName: string;
  developerDescription: string;
  developerDescriptionAz: string;
  developerDescriptionRu: string;
  logoUrl: ImageItem | string;
  coverImageUrl: ImageItem | string;
  images: ImageItem[];
  city: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  locationDescription: string;
  locationDescriptionAz: string;
  locationDescriptionRu: string;
  totalBuildings: number;
  totalApartments: number;
  totalFloors: string | number;
  elevatorsPerBlock: number;
  apartmentsPerFloor: string;
  finishType: string;
  completionYear: number;
  status: string;
  priceRangeMin: number;
  priceRangeMax: number;
  amenities: string;
  features: string;
  contactPhone: string;
  contactEmail: string;
  workingHours: string;
  mainOfficeAddress: string;
  salesOfficeAddress: string;
  landmarkNearby: string;
  financing: {
    available: boolean;
    downPaymentPercent: number;
    durationMonths: number;
    interestRate: number;
    description: string;
  };
  apartmentTypes: Array<{
    bedrooms: number;
    sizeMin?: number;
    sizeMax?: number;
    priceMin?: number;
    priceMax?: number;
    imageUrl?: ImageItem | string;
    bathrooms?: number;
    balcony?: number;
  }>;
}

export function getInitialComplexFormData(
  complex?: ResidentialComplex | null,
): ComplexFormData {
  return {
    name: complex?.name || "",
    nameAz: complex?.nameAz || "",
    nameRu: complex?.nameRu || "",
    description: complex?.description || "",
    descriptionAz: complex?.descriptionAz || "",
    descriptionRu: complex?.descriptionRu || "",
    developerName: complex?.developerName || "",
    developerDescription: complex?.developerDescription || "",
    developerDescriptionAz: complex?.developerDescriptionAz || "",
    developerDescriptionRu: complex?.developerDescriptionRu || "",
    logoUrl: complex?.logoUrl || "",
    coverImageUrl: complex?.coverImageUrl || "",
    images: complex?.images || [],
    city: complex?.city || "",
    district: complex?.district || "",
    address: complex?.address || "",
    lat: complex?.lat || 0,
    lng: complex?.lng || 0,
    locationDescription: complex?.locationDescription || "",
    locationDescriptionAz: complex?.locationDescriptionAz || "",
    locationDescriptionRu: complex?.locationDescriptionRu || "",
    totalBuildings: complex?.totalBuildings || 0,
    totalApartments: complex?.totalApartments || 0,
    totalFloors: complex?.totalFloors || "",
    elevatorsPerBlock: complex?.elevatorsPerBlock || 0,
    apartmentsPerFloor: complex?.apartmentsPerFloor || "",
    finishType: complex?.finishType || "",
    completionYear: complex?.completionYear || new Date().getFullYear(),
    status: complex?.status || "active",
    priceRangeMin: complex?.priceRangeMin || 0,
    priceRangeMax: complex?.priceRangeMax || 0,
    amenities: complex?.amenities?.join(", ") || "",
    features: complex?.features?.join(", ") || "",
    contactPhone: complex?.contactPhone || "",
    contactEmail: complex?.contactEmail || "",
    workingHours: complex?.workingHours || "",
    mainOfficeAddress: complex?.mainOfficeAddress || "",
    salesOfficeAddress: complex?.salesOfficeAddress || "",
    landmarkNearby: complex?.landmarkNearby || "",
    financing: {
      available: complex?.financing?.available || false,
      downPaymentPercent: complex?.financing?.downPaymentPercent || 30,
      durationMonths: complex?.financing?.durationMonths || 48,
      interestRate: complex?.financing?.interestRate || 0,
      description: complex?.financing?.description || "",
    },
    apartmentTypes: complex?.apartmentTypes || [],
  };
}
