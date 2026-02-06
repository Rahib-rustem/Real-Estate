import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PromotionType } from '@apartments/shared';

@Entity('promotion_pricing')
export class PromotionPricing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: PromotionType,
    unique: true,
  })
  @Index()
  type: PromotionType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ name: 'duration_days', type: 'int', default: 7 })
  durationDays: number;

  // Multilingual names
  @Column({ name: 'name_az', type: 'varchar', length: 255 })
  nameAz: string;

  @Column({ name: 'name_ru', type: 'varchar', length: 255, nullable: true })
  nameRu?: string;

  @Column({ name: 'name_en', type: 'varchar', length: 255, nullable: true })
  nameEn?: string;

  // Multilingual descriptions
  @Column({ name: 'description_az', type: 'text', nullable: true })
  descriptionAz?: string;

  @Column({ name: 'description_ru', type: 'text', nullable: true })
  descriptionRu?: string;

  @Column({ name: 'description_en', type: 'text', nullable: true })
  descriptionEn?: string;

  // Display order for UI sorting
  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  // Icon or badge color for UI
  @Column({ name: 'badge_color', type: 'varchar', length: 50, nullable: true })
  badgeColor?: string;

  // Whether this promotion type is available for purchase
  @Column({ name: 'is_active', default: true })
  @Index()
  isActive: boolean;

  // Discount percentage (for bulk purchases or special offers)
  @Column({ name: 'discount_percent', type: 'int', default: 0 })
  discountPercent: number;

  // Minimum purchase quantity for discount
  @Column({ name: 'min_quantity_for_discount', type: 'int', default: 1 })
  minQuantityForDiscount: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  // Last modified by admin
  @Column({ name: 'updated_by_admin_id', type: 'uuid', nullable: true })
  updatedByAdminId?: string;
}
