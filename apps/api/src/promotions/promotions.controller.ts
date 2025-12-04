import { Controller, Get, Post, Put, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PromotionsService } from './promotions.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PromotionType, PromotionStatus } from '@apartments/shared';

@ApiTags('promotions')
@Controller('promotions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a promotion' })
  async create(
    @Body()
    dto: {
      listingId: string;
      type: PromotionType;
      startAt: Date;
      endAt: Date;
      paymentRef?: string;
    },
  ) {
    return this.promotionsService.create(
      dto.listingId,
      dto.type,
      dto.startAt,
      dto.endAt,
      dto.paymentRef,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all promotions' })
  async findAll(@Query('listingId') listingId?: string) {
    return this.promotionsService.findAll(listingId);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active promotions' })
  async findActive(@Query('listingId') listingId?: string) {
    return this.promotionsService.findActive(listingId);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update promotion status' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: PromotionStatus,
  ) {
    return this.promotionsService.updateStatus(id, status);
  }
}

