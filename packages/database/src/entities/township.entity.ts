import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { City } from './city.entity';
import { District } from './district.entity';

@Entity('townships')
@Index(['cityId'])
@Index(['districtId'])
@Index(['name'])
export class Township {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'city_id', nullable: true })
  @Index()
  cityId?: string;

  @ManyToOne(() => City, { nullable: true })
  @JoinColumn({ name: 'city_id' })
  city?: City;

  @Column({ name: 'district_id', nullable: true })
  @Index()
  districtId?: string;

  @ManyToOne(() => District, (district) => district.townships, { nullable: true })
  @JoinColumn({ name: 'district_id' })
  district?: District;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude?: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude?: number;
}

