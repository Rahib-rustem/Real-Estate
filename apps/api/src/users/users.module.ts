import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersService } from './users.service';
import { UsersController } from './users.controller';
import { Customer } from '@apartments/database';

@Module({
  imports: [TypeOrmModule.forFeature([Customer])],
  controllers: [UsersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}

