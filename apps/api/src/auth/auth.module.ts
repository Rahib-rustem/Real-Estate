import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { CustomersModule } from '../users/users.module';
import { AdminUsersModule } from '../admin-users/admin-users.module';
import { OtpService } from './otp.service';
import { Admin, Role } from '@apartments/database';
import { NotificationModule } from '../notifications/notification.module';

@Module({
  imports: [
    CustomersModule,
    AdminUsersModule,
    NotificationModule,
    PassportModule,
    TypeOrmModule.forFeature([Admin, Role]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const jwtSecret = configService.get<string>('JWT_SECRET');
        if (!jwtSecret || jwtSecret === 'your-secret-key') {
          throw new Error(
            'JWT_SECRET environment variable is required and must not be the default value. ' +
            'Please set a strong, unique JWT_SECRET in your environment variables.'
          );
        }
        return {
          secret: jwtSecret,
          signOptions: {
            expiresIn: configService.get<string>('JWT_EXPIRES_IN') || '15m',
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
