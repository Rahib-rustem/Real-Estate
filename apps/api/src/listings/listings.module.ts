import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import { Listing, Address, Media, Customer } from '@apartments/database';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, Address, Media, Customer])],
  controllers: [ListingsController],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}

