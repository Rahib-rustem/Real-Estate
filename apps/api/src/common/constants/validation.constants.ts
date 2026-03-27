import { UserTier, ValidationSeverity, PropertyCategory } from '@apartments/shared';

// User Tier Configuration
export const USER_TIER_CONFIG = {
  [UserTier.NEW]: {
    maxActiveListings: 3,
    maxPerWeek: 5,
    requiresManualApproval: true,
    listingDurationDays: 30,
  },
  [UserTier.VERIFIED]: {
    maxActiveListings: 10,
    maxPerWeek: 15,
    requiresManualApproval: false,
    listingDurationDays: 60,
  },
  [UserTier.PREMIUM]: {
    maxActiveListings: 50,
    maxPerWeek: 100,
    requiresManualApproval: false,
    listingDurationDays: 90,
  },
  [UserTier.AGENT]: {
    maxActiveListings: 200,
    maxPerWeek: 500,
    requiresManualApproval: false,
    listingDurationDays: 120,
  },
};

// Photo Requirements by Category
export const PHOTO_REQUIREMENTS = {
  [PropertyCategory.APARTMENTS]: { min: 4, max: 20 },
  [PropertyCategory.HOUSES]: { min: 4, max: 20 },
  [PropertyCategory.NEW_CONSTRUCTION]: { min: 4, max: 20 },
  [PropertyCategory.COMMERCIAL]: { min: 3, max: 20 },
  [PropertyCategory.LAND]: { min: 1, max: 20 },
  [PropertyCategory.ALL]: { min: 1, max: 20 },
};

/** Per-day rent (AZN) — not comparable to sale / aylıq kirayə minima */
export const DAILY_RENT_PRICE_RANGE = { min: 1, max: 500_000 };

// Price Ranges by Category (in AZN)
export const PRICE_RANGES = {
  [PropertyCategory.APARTMENTS]: { min: 10000, max: 10000000 },
  [PropertyCategory.HOUSES]: { min: 20000, max: 20000000 },
  [PropertyCategory.NEW_CONSTRUCTION]: { min: 15000, max: 15000000 },
  [PropertyCategory.COMMERCIAL]: { min: 20000, max: 100000000 },
  [PropertyCategory.LAND]: { min: 1000, max: 50000000 },
  [PropertyCategory.ALL]: { min: 0, max: 100000000 },
};

// Text Validation Rules
export const TEXT_VALIDATION = {
  TITLE_MIN_LENGTH: 10,
  TITLE_MAX_LENGTH: 200,
  DESCRIPTION_MIN_LENGTH: 50,
  DESCRIPTION_MAX_LENGTH: 5000,
  MAX_CAPS_PERCENTAGE: 30, // Maximum 30% capital letters
  MAX_REPEATED_CHARS: 3, // Maximum 3 repeated characters (e.g., "!!!")
};

// Property Details Validation
export const PROPERTY_VALIDATION = {
  ROOM_COUNT_MIN: 1,
  ROOM_COUNT_MAX: 10,
  AREA_MIN: 10,
  AREA_MAX: 10000,
  FLOOR_MIN: 1,
  FLOOR_MAX: 100,
};

// Prohibited Keywords (spam detection)
export const PROHIBITED_KEYWORDS = {
  SCAM_INDICATORS: [
    'pulsuz',
    'free',
    'ödəniş yoxdur',
    'scam',
    'click here',
    'buraya klik',
    'tələ',
    'fraud',
  ],
  PROHIBITED_ITEMS: [
    'silah',
    'weapon',
    'narkotik',
    'drugs',
    'müharibə',
    'war',
  ],
};

// Duplicate Detection Limits
export const DUPLICATE_LIMITS = {
  MAX_LISTINGS_PER_PHONE: 20,
  RAPID_CREATION_LIMIT: 5, // Max 5 listings per hour
  RAPID_CREATION_WINDOW_HOURS: 1,
  DUPLICATE_CHECK_DAYS: 7, // Check for duplicates within last 7 days
  SIMILAR_PROPERTY_AREA_TOLERANCE: 0.05, // 5% area difference allowed
  SIMILAR_PROPERTY_MIN_MATCHES: 4, // Minimum 4 fields must match to be considered duplicate
};

// Validation Messages
export const VALIDATION_MESSAGES = {
  MISSING_TITLE: {
    field: 'title',
    message: 'Title is required',
    messageAz: 'Başlıq mütləqdir',
    severity: ValidationSeverity.CRITICAL,
  },
  TITLE_TOO_SHORT: {
    field: 'title',
    message: `Title must be at least ${TEXT_VALIDATION.TITLE_MIN_LENGTH} characters`,
    messageAz: `Başlıq ən azı ${TEXT_VALIDATION.TITLE_MIN_LENGTH} simvol olmalıdır`,
    severity: ValidationSeverity.CRITICAL,
  },
  TITLE_TOO_LONG: {
    field: 'title',
    message: `Title must not exceed ${TEXT_VALIDATION.TITLE_MAX_LENGTH} characters`,
    messageAz: `Başlıq ${TEXT_VALIDATION.TITLE_MAX_LENGTH} simvoldan çox olmamalıdır`,
    severity: ValidationSeverity.CRITICAL,
  },
  MISSING_DESCRIPTION: {
    field: 'description',
    message: 'Description is required',
    messageAz: 'Təsvir mütləqdir',
    severity: ValidationSeverity.CRITICAL,
  },
  DESCRIPTION_TOO_SHORT: {
    field: 'description',
    message: `Description must be at least ${TEXT_VALIDATION.DESCRIPTION_MIN_LENGTH} characters`,
    messageAz: `Təsvir ən azı ${TEXT_VALIDATION.DESCRIPTION_MIN_LENGTH} simvol olmalıdır`,
    severity: ValidationSeverity.CRITICAL,
  },
  DESCRIPTION_TOO_LONG: {
    field: 'description',
    message: `Description must not exceed ${TEXT_VALIDATION.DESCRIPTION_MAX_LENGTH} characters`,
    messageAz: `Təsvir ${TEXT_VALIDATION.DESCRIPTION_MAX_LENGTH} simvoldan çox olmamalıdır`,
    severity: ValidationSeverity.CRITICAL,
  },
  INVALID_PRICE: {
    field: 'price',
    message: 'Price must be greater than 0',
    messageAz: 'Qiymət 0-dan böyük olmalıdır',
    severity: ValidationSeverity.CRITICAL,
  },
  PRICE_OUT_OF_RANGE: {
    field: 'price',
    message: 'Price is out of acceptable range for this category',
    messageAz: 'Qiymət bu kateqoriya üçün qəbul edilən aralıqdan kənardadır',
    severity: ValidationSeverity.WARNING,
  },
  INSUFFICIENT_PHOTOS: {
    field: 'media',
    message: 'Insufficient photos for this category',
    messageAz: 'Bu kateqoriya üçün kifayət qədər şəkil yoxdur',
    severity: ValidationSeverity.CRITICAL,
  },
  EXCESSIVE_CAPS: {
    field: 'title',
    message: 'Title contains too many capital letters',
    messageAz: 'Başlıqda çox böyük hərf var',
    severity: ValidationSeverity.WARNING,
  },
  REPEATED_CHARACTERS: {
    field: 'description',
    message: 'Text contains too many repeated characters',
    messageAz: 'Mətndə çox təkrarlanan simvollar var',
    severity: ValidationSeverity.WARNING,
  },
  URL_IN_TITLE: {
    field: 'title',
    message: 'URLs are not allowed in the title',
    messageAz: 'Başlıqda URL-ə icazə verilmir',
    severity: ValidationSeverity.CRITICAL,
  },
  PHONE_IN_TITLE: {
    field: 'title',
    message: 'Phone numbers are not allowed in the title',
    messageAz: 'Başlıqda telefon nömrəsinə icazə verilmir',
    severity: ValidationSeverity.WARNING,
  },
  PROHIBITED_CONTENT: {
    field: 'content',
    message: 'Content contains prohibited keywords',
    messageAz: 'Məzmun qadağan olunmuş açar sözlər ehtiva edir',
    severity: ValidationSeverity.CRITICAL,
  },
  DUPLICATE_LISTING: {
    field: 'listing',
    message: 'You have already created a similar listing recently',
    messageAz: 'Siz artıq bu kimi elan yaratmısınız',
    severity: ValidationSeverity.CRITICAL,
  },
  LIMIT_REACHED: {
    field: 'user',
    message: 'You have reached your listing limit',
    messageAz: 'Elan limitinizə çatdınız',
    severity: ValidationSeverity.CRITICAL,
  },
  WEEKLY_LIMIT_REACHED: {
    field: 'user',
    message: 'You have reached your weekly listing limit',
    messageAz: 'Həftəlik elan limitinizə çatdınız',
    severity: ValidationSeverity.CRITICAL,
  },
  PHONE_LIMIT_REACHED: {
    field: 'phone',
    message: 'This phone number has reached the maximum number of active listings',
    messageAz: 'Bu telefon nömrəsi aktiv elanların maksimum sayına çatıb',
    severity: ValidationSeverity.CRITICAL,
  },
  RAPID_CREATION: {
    field: 'user',
    message: 'Too many listings created in a short time. Please try again later.',
    messageAz: 'Qısa müddətdə çoxlu elan yaradılıb. Zəhmət olmasa sonra yenidən cəhd edin.',
    severity: ValidationSeverity.CRITICAL,
  },
  DUPLICATE_IMAGES: {
    field: 'media',
    message: 'These images have already been used in another listing. Please edit your existing listing or upload new images.',
    messageAz: 'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.',
    severity: ValidationSeverity.CRITICAL,
  },
  SIMILAR_PROPERTY_DUPLICATE: {
    field: 'listing',
    message: 'A similar listing with this phone number already exists. Please edit your existing listing or use promotions to boost it.',
    messageAz: 'Bu telefon nömrəsi ilə artıq oxşar elan var. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.',
    severity: ValidationSeverity.CRITICAL,
  },
  INVALID_ROOM_COUNT: {
    field: 'roomCount',
    message: `Room count must be between ${PROPERTY_VALIDATION.ROOM_COUNT_MIN} and ${PROPERTY_VALIDATION.ROOM_COUNT_MAX}`,
    messageAz: `Otaq sayı ${PROPERTY_VALIDATION.ROOM_COUNT_MIN} və ${PROPERTY_VALIDATION.ROOM_COUNT_MAX} arasında olmalıdır`,
    severity: ValidationSeverity.WARNING,
  },
  INVALID_AREA: {
    field: 'area',
    message: `Area must be between ${PROPERTY_VALIDATION.AREA_MIN} and ${PROPERTY_VALIDATION.AREA_MAX} m²`,
    messageAz: `Sahə ${PROPERTY_VALIDATION.AREA_MIN} və ${PROPERTY_VALIDATION.AREA_MAX} m² arasında olmalıdır`,
    severity: ValidationSeverity.WARNING,
  },
  INVALID_FLOOR: {
    field: 'floor',
    message: `Floor must be between ${PROPERTY_VALIDATION.FLOOR_MIN} and ${PROPERTY_VALIDATION.FLOOR_MAX}`,
    messageAz: `Mərtəbə ${PROPERTY_VALIDATION.FLOOR_MIN} və ${PROPERTY_VALIDATION.FLOOR_MAX} arasında olmalıdır`,
    severity: ValidationSeverity.WARNING,
  },
  FLOOR_EXCEEDS_TOTAL: {
    field: 'floor',
    message: 'Floor cannot exceed total floors',
    messageAz: 'Mərtəbə ümumi mərtəbədən çox ola bilməz',
    severity: ValidationSeverity.WARNING,
  },
};
