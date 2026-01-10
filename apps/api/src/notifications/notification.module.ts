import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Listing, Customer, AdminNotification } from '@apartments/database';
import { NotificationService } from './notification.service';
import { AdminNotificationService } from './admin-notification.service';
import { NotificationGateway } from './notification.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, Customer, AdminNotification]),
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'your-secret-key',
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [NotificationService, AdminNotificationService, NotificationGateway],
  exports: [NotificationService, AdminNotificationService, NotificationGateway],
})
export class NotificationModule {}
