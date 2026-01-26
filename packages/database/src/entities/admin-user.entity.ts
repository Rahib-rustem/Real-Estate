import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Admin } from './admin.entity';

@Entity('admin_users')
@Index(['mobileNumber'])
export class AdminUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'mobile_number', unique: true })
  @Index()
  mobileNumber: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'profile_data', type: 'jsonb', nullable: true })
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    avatarUrl?: string;
  };

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;

  // Link to admin roles
  @OneToMany(() => Admin, (admin) => admin.adminUser)
  adminRoles: Admin[];
}

