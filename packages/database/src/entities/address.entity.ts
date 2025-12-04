import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('addresses')
@Index(['country', 'city'])
@Index(['lat', 'lng']) // For spatial queries (PostGIS can be added later)
export class Address {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id', unique: true })
  listingId: string;

  @OneToOne(() => Listing, (listing) => listing.address)
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column()
  country: string;

  @Column({ nullable: true })
  region?: string;

  @Column()
  city: string;

  @Column()
  street: string;

  @Column({ name: 'postal_code', nullable: true })
  postalCode?: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  lat?: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  lng?: number;
}

