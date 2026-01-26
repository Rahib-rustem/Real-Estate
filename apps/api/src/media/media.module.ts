import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { Media, Listing } from '@apartments/database';
import { MediaProcessor } from './media.processor';
import { ListingsModule } from '../listings/listings.module';

@Module({
  imports: [
    ConfigModule, // For CDN configuration
    TypeOrmModule.forFeature([Media, Listing]),
    BullModule.registerQueue({
      name: 'media-processing',
    }),
    forwardRef(() => ListingsModule), // Import ListingsModule for NSFW detection
  ],
  controllers: [MediaController],
  providers: [MediaService, MediaProcessor],
  exports: [MediaService],
})
export class MediaModule {}

