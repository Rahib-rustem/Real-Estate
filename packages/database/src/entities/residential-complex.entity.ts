import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('residential_complexes')
export class ResidentialComplex {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ name: 'logo_url', nullable: true })
  logoUrl?: string; // Complex or developer logo

  @Column({ name: 'cover_image_url', nullable: true })
  coverImageUrl?: string; // Main cover image

  @Column({ name: 'images', type: 'jsonb', nullable: true })
  images?: string[]; // Array of image URLs

  @Column({ name: 'city', nullable: true })
  @Index()
  city?: string;

  @Column({ name: 'district', nullable: true })
  @Index()
  district?: string;

  @Column({ name: 'address', nullable: true })
  address?: string; // Full address

  @Column({ name: 'lat', type: 'decimal', precision: 10, scale: 8, nullable: true })
  lat?: number; // Latitude

  @Column({ name: 'lng', type: 'decimal', precision: 11, scale: 8, nullable: true })
  lng?: number; // Longitude

  @Column({ name: 'total_buildings', nullable: true })
  totalBuildings?: number; // Number of buildings

  @Column({ name: 'total_apartments', nullable: true })
  totalApartments?: number; // Total number of apartments

  @Column({ name: 'completion_year', nullable: true })
  completionYear?: number; // Year of completion

  @Column({ name: 'status', default: 'active' })
  @Index()
  status: 'active' | 'inactive' | 'upcoming' | 'completed'; // Complex status

  @Column({ name: 'amenities', type: 'jsonb', nullable: true })
  amenities?: string[]; // Amenities (e.g., ["Gym", "Pool", "Parking", "Security"])

  @Column({ name: 'features', type: 'jsonb', nullable: true })
  features?: string[]; // Features (e.g., ["Smart Home", "Central Heating"])

  @Column({ name: 'price_range_min', type: 'decimal', precision: 12, scale: 2, nullable: true })
  priceRangeMin?: number; // Minimum price

  @Column({ name: 'price_range_max', type: 'decimal', precision: 12, scale: 2, nullable: true })
  priceRangeMax?: number; // Maximum price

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

  @OneToMany(() => Listing, (listing) => listing.residentialComplex)
  listings: Listing[];
}
