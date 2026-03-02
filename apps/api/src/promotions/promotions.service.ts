import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThan } from 'typeorm';
import { Promotion } from '@apartments/database';
import {
  PromotionType,
  PromotionStatus,
  Promotion as PromotionTypeShared,
} from '@apartments/shared';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(Promotion)
    private promotionsRepository: Repository<Promotion>,
  ) {}

  async create(
    listingId: string,
    type: PromotionType,
    startAt: Date,
    endAt: Date,
    paymentRef?: string,
  ): Promise<PromotionTypeShared> {
    if (endAt <= startAt) {
      throw new BadRequestException('End date must be after start date');
    }

    const promotion = this.promotionsRepository.create({
      listingId,
      type,
      startAt,
      endAt,
      status: PromotionStatus.ACTIVE,
      paymentRef,
    });

    return (await this.promotionsRepository.save(promotion)) as PromotionTypeShared;
  }

  async findAll(listingId?: string): Promise<PromotionTypeShared[]> {
    const where: { listingId?: string } = {};
    if (listingId) {
      where.listingId = listingId;
    }

    return this.promotionsRepository.find({
      where,
      order: { startAt: 'DESC' },
    }) as Promise<PromotionTypeShared[]>;
  }

  async findActive(listingId?: string): Promise<PromotionTypeShared[]> {
    const now = new Date();
    const where: Record<string, unknown> = {
      status: PromotionStatus.ACTIVE,
      startAt: LessThanOrEqual(now),
      endAt: MoreThan(now),
    };

    if (listingId) {
      where.listingId = listingId;
    }

    return this.promotionsRepository.find({
      where,
      order: { startAt: 'DESC' },
    }) as Promise<PromotionTypeShared[]>;
  }

  async updateStatus(id: string, status: PromotionStatus): Promise<PromotionTypeShared> {
    const promotion = await this.promotionsRepository.findOne({ where: { id } });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    promotion.status = status;
    return (await this.promotionsRepository.save(promotion)) as PromotionTypeShared;
  }
}
