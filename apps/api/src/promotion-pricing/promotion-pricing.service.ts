import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { PromotionPricing } from '@apartments/database';
import { PromotionType } from '@apartments/shared';

const CACHE_KEY = 'promotion_pricing:all';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/** Default fallback when DB has no row for a type (e.g. new env or migration not run). */
export const DEFAULT_PROMOTION_PRICING: Record<
  string,
  { price: number; durationDays: number; name: string; nameAz: string; description: string; descriptionAz: string }
> = {
  [PromotionType.HIGHLIGHT]: {
    price: 3,
    durationDays: 7,
    name: 'Highlighted Listing',
    nameAz: 'İrəli çək',
    description: 'Your listing will be highlighted with a special background color',
    descriptionAz: 'Elanınız xüsusi fon rəngi ilə vurğulanacaq',
  },
  [PromotionType.FEATURED]: {
    price: 5,
    durationDays: 7,
    name: 'VIP Listing',
    nameAz: 'VIP Elan',
    description: 'Your listing will appear in the VIP section on the homepage',
    descriptionAz: 'Elanınız əsas səhifədə VIP bölməsində görünəcək',
  },
  [PromotionType.TOP_PLACEMENT]: {
    price: 7,
    durationDays: 7,
    name: 'Premium Listing',
    nameAz: 'Premium Elan',
    description: 'Your listing will always appear at the top of search results',
    descriptionAz: 'Elanınız həmişə axtarış nəticələrinin ən yuxarısında görünəcək',
  },
};

export type PromotionPricingConfig = {
  price: number;
  durationDays: number;
  name: string;
  nameAz: string;
  description: string;
  descriptionAz: string;
};

@Injectable()
export class PromotionPricingService {
  constructor(
    @InjectRepository(PromotionPricing)
    private readonly promotionPricingRepository: Repository<PromotionPricing>,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
  ) {}

  /**
   * Get pricing config for a single type. Uses cache; falls back to DB then defaults.
   */
  async getPricing(type: PromotionType): Promise<PromotionPricingConfig> {
    const all = await this.getAllPricing();
    const key = type as string;
    return all[key] ?? DEFAULT_PROMOTION_PRICING[key] ?? DEFAULT_PROMOTION_PRICING[PromotionType.HIGHLIGHT];
  }

  /**
   * Get all promotion pricing. Cached for 5 minutes; one DB query on miss.
   */
  async getAllPricing(): Promise<Record<string, PromotionPricingConfig>> {
    const cached = await this.cache.get<Record<string, PromotionPricingConfig>>(CACHE_KEY);
    if (cached != null) {
      return cached;
    }
    return this.loadAndCache();
  }

  /**
   * Invalidate cache. Call after admin updates pricing so next read uses DB.
   */
  async invalidateCache(): Promise<void> {
    await this.cache.del(CACHE_KEY);
  }

  private async loadAndCache(): Promise<Record<string, PromotionPricingConfig>> {
    const rows = await this.promotionPricingRepository.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC' },
    });
    const result: Record<string, PromotionPricingConfig> = {};

    for (const type of Object.keys(DEFAULT_PROMOTION_PRICING)) {
      const row = rows.find((r) => r.type === type);
      const def = DEFAULT_PROMOTION_PRICING[type];
      result[type] = row
        ? {
            price: Number(row.price),
            durationDays: row.durationDays ?? def.durationDays,
            name: row.nameEn ?? def.name,
            nameAz: row.nameAz ?? def.nameAz,
            description: row.descriptionEn ?? def.description,
            descriptionAz: row.descriptionAz ?? def.descriptionAz,
          }
        : { ...def };
    }

    await this.cache.set(CACHE_KEY, result, CACHE_TTL_MS);
    return result;
  }
}
