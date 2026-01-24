import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Agency } from './agency.entity';

@Entity('listing_balances')
@Index(['agencyId'], { unique: true })
export class ListingBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'agency_id' })
  @Index()
  agencyId: string; // Agency that owns the balance

  @ManyToOne(() => Agency)
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @Column({ name: 'quota', type: 'int', default: 0 })
  quota: number; // Total listing quota

  @Column({ name: 'used', type: 'int', default: 0 })
  used: number; // Number of listings used from quota

  @Column({ name: 'last_updated', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated: Date; // Last time balance was updated

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Helper method to get remaining quota
  get remaining(): number {
    return Math.max(0, this.quota - this.used);
  }

  // Helper method to check if quota is available
  get hasQuota(): boolean {
    return this.remaining > 0;
  }
}
