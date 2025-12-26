import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Promotion } from './promotion.entity';
import { AdminUser } from './admin-user.entity';

@Entity('promotion_refunds')
export class PromotionRefund {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'promotion_id' })
  promotionId: string;

  @ManyToOne(() => Promotion)
  @JoinColumn({ name: 'promotion_id' })
  promotion: Promotion;

  @Column({ name: 'admin_user_id', nullable: true })
  adminUserId: string;

  @ManyToOne(() => AdminUser)
  @JoinColumn({ name: 'admin_user_id' })
  adminUser: AdminUser;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'completed' | 'failed';

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'transaction_id' })
  transactionId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date;
}
