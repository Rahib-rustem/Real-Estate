import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum TaxonomyItemType {
  AMENITIES = 'amenities',
  FEATURES = 'features',
}

export enum TaxonomyItemStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('taxonomy_items')
@Index(['type', 'key'], { unique: true })
export class TaxonomyItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: TaxonomyItemType })
  type: TaxonomyItemType;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  key: string;

  @Column({ type: 'enum', enum: TaxonomyItemStatus, default: TaxonomyItemStatus.ACTIVE })
  status: TaxonomyItemStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
