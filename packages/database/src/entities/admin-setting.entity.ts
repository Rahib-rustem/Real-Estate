import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('admin_settings')
export class AdminSetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'jsonb' })
  general: Record<string, any>;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  business: Record<string, any>;

  @Column({ type: 'jsonb' })
  branding: Record<string, any>;

  @Column({ type: 'jsonb' })
  notifications: Record<string, any>;

  @Column({ type: 'jsonb' })
  security: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
