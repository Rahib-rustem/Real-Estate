import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('addresses')
@Index(['city'])
@Index(['lat', 'lng']) // For spatial queries (PostGIS can be added later)
export class Address {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Inverse side of OneToOne - Listing owns the foreign key (address_id)
  @OneToOne(() => Listing, (listing) => listing.address)
  listing: Listing;

  @Column({ nullable: true })
  country?: string;

  @Column()
  city: string;

  @Column()
  street: string;

  @Column({ nullable: true })
  district?: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  lat?: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  lng?: number;
}

