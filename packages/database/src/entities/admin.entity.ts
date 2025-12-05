import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { AdminUser } from './admin-user.entity';
import { Role } from './role.entity';

@Entity('admins')
@Index(['adminUserId', 'roleId'])
export class Admin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'admin_user_id' })
  @Index()
  adminUserId: string;

  @ManyToOne(() => AdminUser, (adminUser) => adminUser.adminRoles)
  @JoinColumn({ name: 'admin_user_id' })
  adminUser: AdminUser;

  @Column({ name: 'role_id' })
  roleId: string;

  @ManyToOne(() => Role)
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
