import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PromotionPricing } from '@apartments/database';
import { PromotionPricingService } from './promotion-pricing.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([PromotionPricing])],
  providers: [PromotionPricingService],
  exports: [PromotionPricingService],
})
export class PromotionPricingModule {}
