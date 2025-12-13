import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { City } from './city.entity';
import { Township } from './township.entity';

@Entity('districts')
@Index(['cityId'])
@Index(['name'])
export class District {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'city_id' })
  @Index()
  cityId: string;

  @ManyToOne(() => City, (city) => city.districts)
  @JoinColumn({ name: 'city_id' })
  city: City;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude?: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude?: number;

  @OneToMany(() => Township, (township) => township.district)
  townships: Township[];
}

