import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Listing, Customer, AdminNotification, CustomerNotification } from '@apartments/database';
import { NotificationService } from './notification.service';
import { AdminNotificationService } from './admin-notification.service';
import { CustomerNotificationService } from './customer-notification.service';
import { CustomerNotificationController } from './customer-notification.controller';
import { NotificationGateway } from './notification.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, Customer, AdminNotification, CustomerNotification]),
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
  controllers: [CustomerNotificationController],
  providers: [NotificationService, AdminNotificationService, CustomerNotificationService, NotificationGateway],
  exports: [NotificationService, AdminNotificationService, CustomerNotificationService, NotificationGateway],
})
export class NotificationModule {}
