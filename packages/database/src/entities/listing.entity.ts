import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToOne,
  OneToMany,
  JoinColumn,
  Index,
  VersionColumn,
} from 'typeorm';
import { Customer } from './customer.entity';
import { Address } from './address.entity';
import { Media } from './media.entity';
import { Promotion } from './promotion.entity';
import { ResidentialComplex } from './residential-complex.entity';
import { ListingStatus, ListingType, PropertyCategory } from '@apartments/shared';

@Entity('listings')
@Index(['status', 'publishedAt'])
@Index(['status', 'createdAt'])
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id' })
  @Index()
  ownerId: string;

  @ManyToOne(() => Customer, (customer) => customer.listings)
  @JoinColumn({ name: 'owner_id' })
  owner: Customer;

  @Column()
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  @Index()
  price: number;

  @Column({
    name: 'listing_type',
    type: 'enum',
    enum: ListingType,
    default: ListingType.RENT,
  })
  @Index()
  listingType: ListingType;

  @Column({
    name: 'owner_type',
    type: 'enum',
    enum: ['owner', 'agent', 'residential_complex'],
    nullable: true,
  })
  @Index()
  ownerType?: 'owner' | 'agent' | 'residential_complex'; // Elanın sahibi, vasitəçi, or Yaşayış kompleksi

  @Column({
    name: 'property_category',
    type: 'enum',
    enum: ['all', 'apartments', 'houses', 'new_construction', 'commercial', 'land'],
    nullable: true,
  })
  @Index()
  propertyCategory?: PropertyCategory;

  @Column({ name: 'property_details', type: 'jsonb', nullable: true })
  propertyDetails?: {
    roomCount?: number;
    area?: number;
    landAreaSot?: number;
    floor?: number;
    totalFloors?: number;
    renovationStatus?: 'renovated' | 'not_renovated';
    hasTitleDeed?: boolean;
    hasMortgage?: boolean;
    rentalType?: 'long_term' | 'daily';
    officeType?: 'business_center' | 'house_apartment' | 'villa';
    commercialType?: 'office' | 'garage' | 'object';
    buildingType?: 'new' | 'old';
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    additionalInfo?: string;
  };

  @Column({ name: 'address_id' })
  addressId: string;

  @OneToOne(() => Address, (address) => address.listing, { cascade: true })
  @JoinColumn({ name: 'address_id' })
  address: Address;

  @Column({ name: 'residential_complex_id', nullable: true })
  @Index()
  residentialComplexId?: string;

  @ManyToOne(() => ResidentialComplex, (complex) => complex.listings, { nullable: true })
  @JoinColumn({ name: 'residential_complex_id' })
  residentialComplex?: ResidentialComplex;

  @Column({
    type: 'enum',
    enum: ListingStatus,
    default: ListingStatus.DRAFT,
  })
  @Index()
  status: ListingStatus;

  @Column({ name: 'published_at', nullable: true })
  @Index()
  publishedAt?: Date;

  @Column({ name: 'expires_at', nullable: true })
  expiresAt?: Date;

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @Column({ name: 'auto_validated', default: false })
  autoValidated: boolean;

  @Column({ name: 'validation_score', type: 'decimal', precision: 3, scale: 2, nullable: true })
  validationScore?: number; // 0.00 to 1.00

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason?: string;

  @Column({ name: 'flagged_for_review', default: false })
  @Index()
  flaggedForReview: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @VersionColumn()
  version: number;

  @DeleteDateColumn({ name: 'deleted_at' })
  @Index()
  deletedAt?: Date;

  /** PostgreSQL tsvector for full-text search (auto-populated by DB trigger) */
  @Column({ name: 'search_vector', type: 'tsvector', nullable: true, select: false })
  searchVector?: any;

  @OneToMany(() => Media, (media) => media.listing)
  media: Media[];

  @OneToMany(() => Promotion, (promotion) => promotion.listing)
  promotions: Promotion[];
}

