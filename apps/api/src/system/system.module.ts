import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { BackupService } from './backup.service';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    NotificationModule,
  ],
  providers: [BackupService],
  exports: [BackupService],
})
export class SystemModule {}

