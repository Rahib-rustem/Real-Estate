import { CreateListingDto, PropertyCategory } from '@/lib/apartments-shared';

export type FilterState = {
  search: string;
  cities: string[];
  listingType: 'sale' | 'rent';
  propertyCategory: PropertyCategory | null;
  commercialType?: 'office' | 'garage' | 'object' | null;
  buildingType?: 'new' | 'old' | null;
  officeType?: 'business_center' | 'house_apartment' | 'villa' | null;
  minPrice?: number;
  maxPrice?: number;
  rooms?: (number | '5+')[];
  sortBy?: 'createdAt' | 'publishedAt' | 'updatedAt' | 'price' | 'area';
  sortOrder?: 'asc' | 'desc';
  district?: string;
  metroStationIds?: string[]; // Array of metro station IDs
  landmarkIds?: string[]; // Array of landmark IDs
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  renovation?: 'any' | 'renovated' | 'not_renovated';
  rentalType?: 'daily' | 'long_term' | null;
  minArea?: number;
  maxArea?: number;
  minLandAreaSot?: number;
  maxLandAreaSot?: number;
  minFloor?: number;
  maxFloor?: number;
  excludeFirstFloor?: boolean;
  excludeTopFloor?: boolean;
  onlyTopFloor?: boolean;
  onlyDevelopers?: boolean;
  listingId?: string;
  swLat?: number;
  swLng?: number;
  neLat?: number;
  neLng?: number;
};

// Create Listing Types
export type Step = 1 | 2 | 3 | 4;
export type OwnerType = 'owner' | 'agent' | 'residential_complex' | null;
export type RenovationStatus = 'renovated' | 'not_renovated' | null;
export type RentalType = 'long_term' | 'daily' | null;

export interface CreateListingFormData extends CreateListingDto {
  propertyCategory?: PropertyCategory;
  commercialType?: 'office' | 'garage' | 'object';
  district?: string;
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  floor?: number;
  totalFloors?: number;
  renovationStatus?: RenovationStatus;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: RentalType;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalInfo?: string;
  images?: File[];
  video?: File | null;
  videoEdits?: VideoEdits;
}

export interface LocationState {
  lat: number;
  lng: number;
}

export type VideoTextPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type VideoTextStyle = 'title' | 'subtitle' | 'caption';

export type VideoEffect =
  | 'none'
  | 'cinematic'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vintage'
  | 'vibrant'
  | 'soft';

export type VideoRotation = 0 | 90 | 180 | 270;
export type VideoFlip = 'none' | 'horizontal' | 'vertical' | 'both';
export type VideoAspectRatio = '16:9' | '9:16' | '4:3' | '1:1' | 'original';

export interface VideoCrop {
  x: number;      // X offset (percentage 0-100)
  y: number;      // Y offset (percentage 0-100)
  width: number;  // Width (percentage 0-100)
  height: number; // Height (percentage 0-100)
}

export interface OverlayElement {
  id: string;
  type: 'text' | 'drawing' | 'icon' | 'emoji';
  x: number;  // percentage 0-100
  y: number;  // percentage 0-100
  // Text
  text?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  // Drawing
  pathData?: string;  // SVG path data from fabric.js
  strokeColor?: string;
  strokeWidth?: number;
  // Icon
  iconId?: string;
  scale?: number;
  // Emoji
  emoji?: string;         // Native emoji character
  emojiUnified?: string;  // Unified code (e.g. "1f600")
}

export interface VideoEdits {
  // Basic editing
  trimStart: number;
  trimEnd: number;

  // Visual effects
  effect: VideoEffect;
  brightness: number;   // -1 to 1 (0 = no change)
  contrast: number;     // 0 to 2 (1 = no change)
  saturation: number;   // 0 to 2 (1 = no change)

  // Text overlay
  overlayText: string;
  textPosition: VideoTextPosition;
  textStyle: VideoTextStyle;
  textColor: string;           // CSS color name (default: 'white')

  // Audio
  muteOriginal: boolean;
  music?: File | null;
  addMusic?: boolean;   // Fallback: random track if no musicUrl
  musicUrl?: string | null; // Selected track URL (from music picker)
  musicVolume?: number; // 0-1, default 0.8

  // Transform
  rotate: VideoRotation;
  flip: VideoFlip;
  speed: number;        // 0.25 to 4 (1 = normal)

  // Crop/Aspect ratio
  crop?: VideoCrop;
  aspectRatio: VideoAspectRatio;

  // Rich overlay elements (fabric.js)
  overlayElements?: OverlayElement[];
  // Canvas dimensions used when creating overlays (needed for backend scaling)
  overlayCanvasWidth?: number;
  overlayCanvasHeight?: number;
}
