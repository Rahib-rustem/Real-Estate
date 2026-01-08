import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NewsletterSubscriber, Admin } from '@apartments/database';
import { NewsletterController } from './newsletter.controller';
import { NewsletterService } from './newsletter.service';
import { AdminModule } from '../admin/admin.module';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([NewsletterSubscriber, Admin]),
    AdminModule,
    NotificationModule,
  ],
  controllers: [NewsletterController],
  providers: [NewsletterService],
  exports: [NewsletterService],
})
export class NewsletterModule {}
