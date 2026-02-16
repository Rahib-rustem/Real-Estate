import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { Customer } from './customer.entity';
import { EntityStatus } from './business-application.entity';

// Apartment type interface for structured data
export interface ApartmentType {
  bedrooms: number; // Number of bedrooms (1, 2, 3, 4, etc.)
  sizeMin?: number; // Minimum size in m²
  sizeMax?: number; // Maximum size in m²
  priceMin?: number; // Minimum price
  priceMax?: number; // Maximum price
  imageUrl?: string; // Floor plan image URL
  bathrooms?: number; // Number of bathrooms (Sanitar qovşaq)
  balcony?: number; // Number of balconies (Eyvan)
}

// Financing option interface
export interface FinancingOption {
  available: boolean; // Whether financing is available
  downPaymentPercent?: number; // Down payment percentage (e.g., 30)
  durationMonths?: number; // Credit duration in months (e.g., 24)
  interestRate?: number; // Interest rate (0 for interest-free)
  description?: string; // Additional financing details
}

@Entity('residential_complexes')
export class ResidentialComplex {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', nullable: true })
  @Index()
  ownerId?: string;

  @ManyToOne(() => Customer, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner?: Customer;

  @Column({ name: 'name' })
  @Index()
  name: string; // Complex name (e.g., "28 May Mall Residence")

  @Column({ name: 'name_az', nullable: true })
  nameAz?: string; // Azerbaijani name

  @Column({ name: 'name_ru', nullable: true })
  nameRu?: string; // Russian name

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'description_az', type: 'text', nullable: true })
  descriptionAz?: string;

  @Column({ name: 'description_ru', type: 'text', nullable: true })
  descriptionRu?: string;

  @Column({ name: 'developer_name', nullable: true })
  developerName?: string; // Developer/builder name

  @Column({ name: 'developer_description', type: 'text', nullable: true })
  developerDescription?: string; // Developer company description (EN)

  @Column({ name: 'developer_description_az', type: 'text', nullable: true })
  developerDescriptionAz?: string; // Developer company description (AZ)

  @Column({ name: 'developer_description_ru', type: 'text', nullable: true })
  developerDescriptionRu?: string; // Developer company description (RU)

  @Column({ name: 'logo_url', type: 'text', nullable: true })
  logoUrl?: string; // Complex or developer logo

  @Column({ name: 'cover_image_url', type: 'text', nullable: true })
  coverImageUrl?: string; // Main cover image

  @Column({ name: 'images', type: 'jsonb', nullable: true })
  images?: string[]; // Array of image URLs

  @Column({ name: 'city', nullable: true })
  @Index()
  city?: string;

  @Column({ name: 'district', nullable: true })
  @Index()
  district?: string;

  @Column({ name: 'address', type: 'text', nullable: true })
  address?: string; // Full address

  @Column({ name: 'lat', type: 'decimal', precision: 10, scale: 8, nullable: true })
  lat?: number; // Latitude

  @Column({ name: 'lng', type: 'decimal', precision: 11, scale: 8, nullable: true })
  lng?: number; // Longitude

  @Column({ name: 'total_buildings', nullable: true })
  totalBuildings?: number; // Number of buildings

  @Column({ name: 'total_apartments', nullable: true })
  totalApartments?: number; // Total number of apartments

  @Column({ name: 'total_floors', nullable: true })
  totalFloors?: number; // Total number of floors in buildings

  @Column({ name: 'elevators_per_block', nullable: true })
  elevatorsPerBlock?: number; // Number of elevators per building/block

  @Column({ name: 'apartments_per_floor', nullable: true })
  apartmentsPerFloor?: string; // Range of apartments per floor (e.g., "4-6")

  @Column({ name: 'apartment_types', type: 'jsonb', nullable: true })
  apartmentTypes?: ApartmentType[]; // Different apartment types with details

  @Column({ name: 'finish_type', nullable: true })
  finishType?: string; // "raw", "fully_finished", "both"

  @Column({ name: 'completion_year', nullable: true })
  completionYear?: number; // Year of completion

  @Column({ name: 'status', default: 'active' })
  @Index()
  status: 'active' | 'inactive' | 'upcoming' | 'completed'; // Complex construction/project status

  @Column({
    name: 'entity_status',
    type: 'enum',
    enum: EntityStatus,
    enumName: 'entity_status_enum',
    default: EntityStatus.DRAFT,
  })
  @Index()
  entityStatus: EntityStatus; // Business page visibility status

  @Column({ name: 'trial_start_at', type: 'timestamp', nullable: true })
  trialStartAt?: Date;

  @Column({ name: 'trial_end_at', type: 'timestamp', nullable: true })
  trialEndAt?: Date;

  @Column({ name: 'trial_listing_quota', type: 'int', nullable: true })
  trialListingQuota?: number;

  /** Number of trial listing slots ever consumed (never decreases when listing is deleted). */
  @Column({ name: 'trial_listing_used', type: 'int', default: 0 })
  trialListingUsed: number;

  @Column({ name: 'trial_is_active', type: 'boolean', default: false })
  trialIsActive: boolean;

  @Column({ name: 'trial_grace_period_end_at', type: 'timestamp', nullable: true })
  trialGracePeriodEndAt?: Date;

  @Column({ name: 'amenities', type: 'jsonb', nullable: true })
  amenities?: string[]; // Amenities (e.g., ["Gym", "Pool", "Parking", "Security"])

  @Column({ name: 'features', type: 'jsonb', nullable: true })
  features?: string[]; // Features (e.g., ["Smart Home", "Central Heating"])

  @Column({ name: 'price_range_min', type: 'decimal', precision: 12, scale: 2, nullable: true })
  priceRangeMin?: number; // Minimum price

  @Column({ name: 'price_range_max', type: 'decimal', precision: 12, scale: 2, nullable: true })
  priceRangeMax?: number; // Maximum price

  @Column({ name: 'financing', type: 'jsonb', nullable: true })
  financing?: FinancingOption; // Financing/credit options

  @Column({ name: 'contact_email', type: 'text', nullable: true })
  contactEmail?: string; // Contact email

  @Column({ name: 'contact_phone', type: 'text', nullable: true })
  contactPhone?: string; // Contact phone number

  @Column({ name: 'main_office_address', type: 'text', nullable: true })
  mainOfficeAddress?: string; // Main office address

  @Column({ name: 'sales_office_address', type: 'text', nullable: true })
  salesOfficeAddress?: string; // Sales office address

  @Column({ name: 'working_hours', type: 'text', nullable: true })
  workingHours?: string; // Working hours (e.g., "Monday–Saturday, 09:00–18:00")

  @Column({ name: 'landmark_nearby', type: 'text', nullable: true })
  landmarkNearby?: string; // Nearby landmark (e.g., "Near Heydar Aliyev Center")

  @Column({ name: 'location_description', type: 'text', nullable: true })
  locationDescription?: string; // Location area description (EN)

  @Column({ name: 'location_description_az', type: 'text', nullable: true })
  locationDescriptionAz?: string; // Location area description (AZ)

  @Column({ name: 'location_description_ru', type: 'text', nullable: true })
  locationDescriptionRu?: string; // Location area description (RU)

  @Column({ name: 'view_count', default: 0 })
  viewCount: number; // Number of views

  @Column({ name: 'listing_count', default: 0 })
  @Index()
  listingCount: number; // Number of listings in this complex

  @Column({ name: 'is_featured', default: false })
  @Index()
  isFeatured: boolean; // Featured complex

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;

  @OneToMany(() => Listing, (listing) => listing.residentialComplex)
  listings: Listing[];
}
