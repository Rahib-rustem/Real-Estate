import { z } from 'zod';
import { ListingType, PropertyCategory } from '@/lib/apartments-shared';
import { validatePhoneFormat, normalizePhoneNumber } from '../utils/phoneFormatter';

/** Mənzil / yeni tikili — same detail rules (room, area, floor) */
function isApartmentLikeCategory(category: PropertyCategory | undefined): boolean {
  return (
    category === PropertyCategory.APARTMENTS || category === PropertyCategory.NEW_CONSTRUCTION
  );
}

// Address schema
const addressSchema = z.object({
  city: z.string().min(1, 'Şəhər seçilməlidir'),
  street: z.string().min(1, 'Ünvan (dəqiq yerləşmə) tələb olunur'), // Required for all listing types
  district: z.string().optional(),
  township: z.string().optional(), // Added township to address schema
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
  propertyCategory: z.nativeEnum(PropertyCategory, {
    required_error: 'Əmlakın növü seçilməlidir',
  }),
  ownerType: z.enum(['owner', 'agent', 'residential_complex']).optional(),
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
    isSimplifiedForm = false,
    isOfficeForm = false,
    isObjectForm = false,
    hasDistricts = false,
    hasTownships = false,
    selectedDistrictId = '',
    selectedTownshipId = '',
  } = options;

  return baseListingSchema
    .extend({
      images: requireImages
        ? z.array(z.instanceof(File)).min(minImages, `Kifayət qədər fayl seçilməyib. Minimum: ${minImages} fayl`)
        : z.array(z.instanceof(File)).optional(),
      contactName: z.string().min(1, 'Ad tələb olunur'), // Always required
      contactEmail: z.string().email('Düzgün email ünvanı daxil edin').min(1, 'Email tələb olunur'), // Always required
      contactPhone: z.string().min(1, 'Mobil nömrə tələb olunur'), // Always required for all listing types
    })
    .superRefine((data, ctx) => {
    // Validate required fields based on property category
    const category = data.propertyCategory;

    // For apartments & new construction — require roomCount and area
    if (isApartmentLikeCategory(category)) {
      if (data.roomCount === undefined || data.roomCount === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Otaq sayı tələb olunur',
          path: ['roomCount'],
        });
      }

      if (data.area === undefined || data.area === null || data.area <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sahə tələb olunur',
          path: ['area'],
        });
      }
    }

    // For commercial (offices only) - require roomCount and area
    // Note: Garage is simplified form (isSimplifiedForm=true), so it's excluded here
    // Note: Objects (Obyekt) don't require roomCount, only area
    if (category === PropertyCategory.COMMERCIAL && !isSimplifiedForm && !isObjectForm) {
      // This applies to offices only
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

    // For objects (Obyekt) - only require area, not roomCount
    if (category === PropertyCategory.COMMERCIAL && isObjectForm) {
      if (!data.area || data.area <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sahə tələb olunur',
          path: ['area'],
        });
      }
    }

    // For simplified forms (Garage) - only require area
    if (isSimplifiedForm && category === PropertyCategory.COMMERCIAL) {
      if (!data.area || data.area <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sahə tələb olunur',
          path: ['area'],
        });
      }
    }

    // For houses - require area and landAreaSot (roomCount is optional)
    if (category === PropertyCategory.HOUSES) {
      if (!data.area || data.area <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sahə tələb olunur',
          path: ['area'],
        });
      }

      if (!data.landAreaSot || data.landAreaSot <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Torpağın sahəsi (sot) tələb olunur',
          path: ['landAreaSot'],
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

    // For apartments & new construction — require floor info (houses don't have floor field)
    if (isApartmentLikeCategory(category)) {
      if (data.floor === undefined || data.floor === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Mərtəbə tələb olunur',
          path: ['floor'],
        });
      }
      if (data.totalFloors === undefined || data.totalFloors === null || data.totalFloors <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Ümumi mərtəbə sayı tələb olunur',
          path: ['totalFloors'],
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

    // Contact phone validation - validate format if provided
    // Prefilled numbers from system are trusted and should not be validated
    if (data.contactPhone && data.contactPhone.trim()) {
      if (!isPhonePrefilled) {
        const normalized = normalizePhoneNumber(data.contactPhone.trim());
        if (!validatePhoneFormat(normalized)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Düzgün mobil nömrə formatı daxil edin. Format: +994(70/77/99/50/51/55)XXX-XX-XX',
            path: ['contactPhone'],
          });
        }
      }
    } else {
      // Phone is required for all listing types
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mobil nömrə tələb olunur',
        path: ['contactPhone'],
      });
    }

    // Validate price is reasonable (günlük kirayə = AZN/gün, aşağı məbləğlər normaldır)
    if (data.price && data.price > 0) {
      const isDailyRent =
        data.listingType === ListingType.RENT && data.rentalType === 'daily';
      const minSanePrice = isDailyRent ? 1 : 100;
      if (data.price < minSanePrice) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: isDailyRent
            ? 'Günlük kirayə üçün qiymət 1 ₼-dən az ola bilməz'
            : 'Qiymət çox aşağıdır',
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

