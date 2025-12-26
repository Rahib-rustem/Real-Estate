import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResidentialComplex, Listing, Admin, Role, Permission } from '@apartments/database';
import { ResidentialComplexesController, AdminResidentialComplexesController } from './residential-complexes.controller';
import { ResidentialComplexesService } from './residential-complexes.service';
import { AdminGuard } from '../admin/guards/admin.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([ResidentialComplex, Listing, Admin, Role, Permission]),
  ],
  controllers: [ResidentialComplexesController, AdminResidentialComplexesController],
  providers: [ResidentialComplexesService, AdminGuard],
  exports: [ResidentialComplexesService],
})
export class ResidentialComplexesModule {}
