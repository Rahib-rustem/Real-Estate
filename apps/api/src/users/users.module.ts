import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersService } from './users.service';
import { UsersController } from './users.controller';
import { Customer } from '@apartments/database';
import { SanitizeModule } from '../common/sanitization/sanitize.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Customer]),
    SanitizeModule,
  ],
  controllers: [UsersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}

