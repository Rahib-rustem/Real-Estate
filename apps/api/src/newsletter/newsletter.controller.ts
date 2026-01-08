import { Controller, Post, Get, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { NewsletterService } from './newsletter.service';
import { SubscribeNewsletterDto, UnsubscribeNewsletterDto } from './dto/subscribe.dto';
import { Public } from '../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';

@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Post('subscribe')
  @Public()
  @ApiOperation({ summary: 'Subscribe to newsletter' })
  @ApiResponse({ status: 201, description: 'Successfully subscribed' })
  @ApiResponse({ status: 409, description: 'Email already subscribed' })
  async subscribe(@Body() dto: SubscribeNewsletterDto) {
    return this.newsletterService.subscribe(dto);
  }

  @Post('unsubscribe')
  @Public()
  @ApiOperation({ summary: 'Unsubscribe from newsletter' })
  @ApiResponse({ status: 200, description: 'Successfully unsubscribed' })
  async unsubscribe(@Body() dto: UnsubscribeNewsletterDto) {
    await this.newsletterService.unsubscribe(dto.token);
    return { message: 'Successfully unsubscribed' };
  }

  @Get('verify/:token')
  @Public()
  @ApiOperation({ summary: 'Verify email subscription' })
  @ApiResponse({ status: 200, description: 'Email verified' })
  async verify(@Param('token') token: string) {
    await this.newsletterService.verify(token);
    return { message: 'Email verified successfully' };
  }

  // Admin endpoints
  @Get('subscribers')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all newsletter subscribers (admin only)' })
  async getAllSubscribers(@Query('activeOnly') activeOnly?: string) {
    const active = activeOnly === 'true';
    return this.newsletterService.findAll(active);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get newsletter statistics (admin only)' })
  async getStats() {
    return this.newsletterService.getStats();
  }

  @Delete('subscribers/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a subscriber (admin only)' })
  async deleteSubscriber(@Param('id') id: string) {
    await this.newsletterService.deleteSubscriber(id);
    return { message: 'Subscriber deleted successfully' };
  }

  @Post('subscribers/:id/approve')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Manually approve a subscriber (admin only)' })
  async approveSubscriber(@Param('id') id: string) {
    const subscriber = await this.newsletterService.approveSubscriber(id);
    return { message: 'Subscriber approved successfully', subscriber };
  }
}
