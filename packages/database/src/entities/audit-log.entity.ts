import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('audit_logs')
@Index(['actorId', 'timestamp'])
@Index(['entityType', 'entityId'])
@Index(['timestamp'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'actor_id' })
  @Index()
  actorId: string;

  @Column()
  action: string;

  @Column({ name: 'entity_type' })
  @Index()
  entityType: string;

  @Column({ name: 'entity_id' })
  @Index()
  entityId: string;

  @Column({ type: 'jsonb', nullable: true })
  payload?: Record<string, any>;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  @Index()
  timestamp: Date;
}

