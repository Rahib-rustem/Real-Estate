import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { AgencyMember } from './agency-member.entity';
import { AgencyJoinRequest } from './agency-join-request.entity';

@Entity('agencies')
export class Agency {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name' })
  @Index()
  name: string; // Agency company name

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'logo_url', nullable: true })
  logoUrl?: string;

  @Column({ name: 'banner_url', nullable: true })
  bannerUrl?: string;

  @Column({ name: 'address', nullable: true })
  address?: string; // Location/area

  @Column({ name: 'working_hours', nullable: true })
  workingHours?: string; // e.g., "Hər gün: 10:00 - 20:00"

  @Column({ name: 'is_active', default: true })
  @Index()
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;

  @OneToMany(() => AgencyMember, (member) => member.agency)
  members: AgencyMember[];

  @OneToMany(() => AgencyJoinRequest, (request) => request.agency)
  joinRequests: AgencyJoinRequest[];
}

