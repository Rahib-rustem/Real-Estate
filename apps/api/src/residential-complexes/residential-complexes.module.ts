import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResidentialComplex, Listing, Admin, Role, Permission } from '@apartments/database';
import {
  ResidentialComplexesController,
  AdminResidentialComplexesController,
} from './residential-complexes.controller';
import { ResidentialComplexesService } from './residential-complexes.service';
import { AdminGuard } from '../admin/guards/admin.guard';
import { ListingsModule } from '../listings/listings.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ResidentialComplex, Listing, Admin, Role, Permission]),
    AuditModule,
    forwardRef(() => ListingsModule), // Import ListingsModule to use ListingsService
  ],
  controllers: [ResidentialComplexesController, AdminResidentialComplexesController],
  providers: [ResidentialComplexesService, AdminGuard],
  exports: [ResidentialComplexesService],
})
export class ResidentialComplexesModule {}
