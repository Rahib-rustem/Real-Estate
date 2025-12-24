import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing, Customer } from '@apartments/database';
import { NotificationService } from './notification.service';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, Customer])],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
