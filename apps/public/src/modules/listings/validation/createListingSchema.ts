import { z } from 'zod';
import { ListingType, PropertyCategory } from '@apartments/shared';
import { validatePhoneFormat, normalizePhoneNumber } from '../utils/phoneFormatter';

// Address schema
const addressSchema = z.object({
  city: z.string().min(1, 'Şəhər seçilməlidir'),
  street: z.string().optional(),
  district: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

// Base schema with common fields
const baseListingSchema = z.object({
  listingType: z.nativeEnum(ListingType, {
    required_error: 'Elan tipi seçilməlidir',
  }),
  price: z
    .number({
      required_error: 'Qiymət tələb olunur',
      invalid_type_error: 'Qiymət rəqəm olmalıdır',
    })
    .min(1, 'Qiymət tələb olunur')
    .positive('Qiymət 0-dan böyük olmalıdır'),
  address: addressSchema,
  propertyCategory: z.nativeEnum(PropertyCategory).optional(),
  ownerType: z.enum(['owner', 'agent']).optional(),
  district: z.string().optional(),
  roomCount: z.number().int().min(0).optional(),
  area: z.number().positive().optional(),
  landAreaSot: z.number().positive().optional(),
  floor: z.number().int().min(0).optional(),
  totalFloors: z.number().int().positive().optional(),
  renovationStatus: z.enum(['renovated', 'not_renovated']).nullable().optional(),
  hasTitleDeed: z.boolean().optional(),
  hasMortgage: z.boolean().optional(),
  rentalType: z.enum(['long_term', 'daily']).nullable().optional(),
  officeType: z.enum(['business_center', 'house_apartment', 'villa']).optional(),
  contactName: z.string().optional(),
  contactEmail: z
    .string()
    .email('Düzgün email ünvanı daxil edin')
    .optional()
    .or(z.literal('')),
  contactPhone: z.string().optional(),
  additionalInfo: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
});

// Helper function to create validation schema with dynamic requirements
export const createListingValidationSchema = (options: {
  requireImages?: boolean;
  requireContactPhone?: boolean;
  minImages?: number;
  isSimplifiedForm?: boolean;
  isOfficeForm?: boolean;
  isObjectForm?: boolean;
  isPhonePrefilled?: boolean; // If phone is prefilled from system, skip format validation
  hasDistricts?: boolean; // If selected city has districts, district is required
  hasTownships?: boolean; // If selected district has townships, township is required
  selectedDistrictId?: string; // Selected district ID for township validation
  selectedTownshipId?: string; // Selected township ID for validation
}) => {
  const {
    requireImages = true,
    requireContactPhone = false,
    minImages = 1,
    isPhonePrefilled = false,
    hasDistricts = false,
    hasTownships = false,
    selectedDistrictId = '',
    selectedTownshipId = '',
  } = options;

  return baseListingSchema
    .extend({
      images: requireImages
        ? z.array(z.instanceof(File)).min(minImages, `Minimum ${minImages} şəkil tələb olunur`)
        : z.array(z.instanceof(File)).optional(),
      contactPhone: requireContactPhone
        ? z.string().min(1, 'Mobil nömrə tələb olunur')
        : z.string().optional(),
    })
    .superRefine((data, ctx) => {
    // Validate required fields based on property category
    const category = data.propertyCategory;

    // For apartments, houses, commercial (offices) - require roomCount and area
    if (
      category === PropertyCategory.APARTMENTS ||
      category === PropertyCategory.HOUSES ||
      category === PropertyCategory.COMMERCIAL
    ) {
      if (!data.roomCount && data.roomCount !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Otaq sayı tələb olunur',
          path: ['roomCount'],
        });
      }

      if (!data.area || data.area <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sahə tələb olunur',
          path: ['area'],
        });
      }
    }

    // For land - require landAreaSot
    if (category === PropertyCategory.LAND) {
      if (!data.landAreaSot || data.landAreaSot <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Torpaq sahəsi (sot) tələb olunur',
          path: ['landAreaSot'],
        });
      }
    }

    // For apartments and houses - require floor info
    if (
      category === PropertyCategory.APARTMENTS ||
      category === PropertyCategory.HOUSES
    ) {
      if (data.floor === undefined || data.floor === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Mərtəbə tələb olunur',
          path: ['floor'],
        });
      }
    }

    // For rent listings - require rentalType
    if (data.listingType === ListingType.RENT) {
      if (!data.rentalType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Kirayə tipi seçilməlidir',
          path: ['rentalType'],
        });
      }
    }

    // Contact phone validation - only validate format if provided and not empty
    // Prefilled numbers from system are trusted and should not be validated
    if (data.contactPhone && data.contactPhone.trim() && !isPhonePrefilled) {
      const normalized = normalizePhoneNumber(data.contactPhone.trim());
      if (!validatePhoneFormat(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Düzgün mobil nömrə formatı daxil edin. Format: +994(70/77/99/50/51/55)XXX-XX-XX',
          path: ['contactPhone'],
        });
      }
    }

    // Validate price is reasonable
    if (data.price && data.price > 0) {
      if (data.price < 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Qiymət çox aşağıdır',
          path: ['price'],
        });
      }
    }

    // Validate district if city has districts
    if (hasDistricts) {
      if (!data.district || !data.district.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Rayon seçilməlidir',
          path: ['district'],
        });
      }
    }

    // Validate township if district has townships
    // If district is selected and has townships, township must be selected
    if (hasTownships && hasDistricts && selectedDistrictId) {
      if (!selectedTownshipId || selectedTownshipId.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Qəsəbə seçilməlidir',
          path: ['township'],
        });
      }
    }
  });
};

// Type inference from base schema
export type CreateListingFormInput = z.infer<typeof baseListingSchema> & {
  images?: File[];
};

