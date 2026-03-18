/**
 * Zod schemas aligned with API DTOs (class-validator).
 * Use for frontend validation before API calls.
 */
import { z } from 'zod';

const listingTypeEnum = z.enum(['sale', 'rent']);
const propertyCategoryEnum = z.enum([
  'all', 'apartments', 'houses', 'new_construction', 'commercial', 'land',
]);

export const addressSchema = z.object({
  city: z.string(),
  street: z.string().optional(),
  district: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export const createListingSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  price: z.number().min(1, 'Qiymət 0-dan böyük olmalıdır'),
  listingType: listingTypeEnum,
  propertyCategory: propertyCategoryEnum.optional(),
  ownerType: z.enum(['owner', 'agent', 'residential_complex']).optional(),
  residentialComplexId: z.string().optional(),
  address: addressSchema,
  district: z.string().optional(),
  roomCount: z.number().optional(),
  area: z.number().optional(),
  landAreaSot: z.number().optional(),
  floor: z.number().optional(),
  totalFloors: z.number().optional(),
  renovationStatus: z.enum(['renovated', 'not_renovated']).optional(),
  hasTitleDeed: z.boolean().optional(),
  hasMortgage: z.boolean().optional(),
  rentalType: z.enum(['long_term', 'daily']).optional(),
  officeType: z.enum(['business_center', 'house_apartment', 'villa']).optional(),
  commercialType: z.enum(['office', 'garage', 'object']).optional(),
  buildingType: z.enum(['new', 'old']).optional(),
  contactName: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().optional(),
  additionalInfo: z.string().optional(),
  images: z.array(z.string()).optional(),
});

export const updateListingSchema = createListingSchema.partial().extend({
  address: addressSchema.partial().optional(),
  residentialComplexId: z.string().nullable().optional(),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
