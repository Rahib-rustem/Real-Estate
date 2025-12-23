import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { ValidationSeverity, ValidationError } from '@apartments/shared';

@Entity('listing_validations')
@Index(['listingId', 'validatedAt'])
export class ListingValidationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id' })
  @Index()
  listingId: string;

  @ManyToOne(() => Listing, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({ name: 'validation_type', length: 50 })
  validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check';

  @Column({ name: 'is_valid' })
  isValid: boolean;

  @Column({
    type: 'enum',
    enum: ValidationSeverity,
    nullable: true,
  })
  severity: ValidationSeverity | null;

  @Column({ type: 'jsonb', nullable: true })
  errors: ValidationError[];

  @Column({ type: 'jsonb', nullable: true })
  warnings: ValidationError[];

  @CreateDateColumn({ name: 'validated_at' })
  validatedAt: Date;
}
