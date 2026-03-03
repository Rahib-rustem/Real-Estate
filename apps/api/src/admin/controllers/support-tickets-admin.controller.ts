import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { SupportTicketsAdminService } from '../services/support-tickets-admin.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { TicketStatus, TicketPriority, MessageSenderType } from '@apartments/database';
import {
  CreateTicketDto,
  AddTicketMessageDto,
  CreateTicketCategoryDto,
  UpdateTicketCategoryDto,
  CreateTicketTemplateDto,
  UpdateTicketTemplateDto,
} from '../dto/support-tickets-admin.dto';

@Controller('admin/support-tickets')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class SupportTicketsAdminController {
  constructor(private readonly supportTicketsService: SupportTicketsAdminService) {}

  // Tickets Management

  @Post()
  @RequirePermission('support.write')
  async createTicket(@Request() req, @Body() ticketData: CreateTicketDto) {
    return this.supportTicketsService.createTicket(ticketData, req.user.id);
  }

  @Get()
  @RequirePermission('support.read')
  async getAllTickets(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: TicketStatus,
    @Query('priority') priority?: TicketPriority,
    @Query('categoryId') categoryId?: string,
    @Query('assignedToId') assignedToId?: string,
    @Query('customerId') customerId?: string,
    @Query('search') search?: string,
    @Query('slaBreached') slaBreached?: string,
  ) {
    return this.supportTicketsService.getAllTickets({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      priority,
      categoryId,
      assignedToId,
      customerId,
      search,
      slaBreached: slaBreached === 'true' ? true : slaBreached === 'false' ? false : undefined,
    });
  }

  @Get('statistics')
  @RequirePermission('support.read')
  async getStatistics() {
    return this.supportTicketsService.getTicketStatistics();
  }

  @Get(':id')
  @RequirePermission('support.read')
  async getTicketById(@Param('id') id: string) {
    return this.supportTicketsService.getTicketById(id);
  }

  @Patch(':id/assign')
  @RequirePermission('support.write')
  async assignTicket(@Param('id') id: string, @Request() req) {
    return this.supportTicketsService.assignTicket(id, req.user.id);
  }

  @Patch(':id/status')
  @RequirePermission('support.write')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: TicketStatus,
    @Request() req,
  ) {
    return this.supportTicketsService.updateTicketStatus(id, status, req.user.id);
  }

  @Patch(':id/priority')
  @RequirePermission('support.write')
  async updatePriority(
    @Param('id') id: string,
    @Request() req,
    @Body('priority') priority: TicketPriority,
  ) {
    return this.supportTicketsService.updateTicketPriority(id, priority, req.user.id);
  }

  // Messages Management

  @Post(':id/messages')
  @RequirePermission('support.write')
  async addMessage(
    @Param('id') ticketId: string,
    @Request() req,
    @Body() messageData: AddTicketMessageDto,
  ) {
    return this.supportTicketsService.addMessage(ticketId, {
      senderType: MessageSenderType.ADMIN,
      senderId: req.user.id,
      message: messageData.message,
      attachments: messageData.attachments,
      isInternal: messageData.isInternal,
    });
  }

  @Get(':id/messages')
  @RequirePermission('support.read')
  async getMessages(
    @Param('id') ticketId: string,
    @Query('includeInternal') includeInternal?: string,
  ) {
    return this.supportTicketsService.getTicketMessages(ticketId, includeInternal === 'true');
  }

  @Patch(':id/messages/mark-read')
  @RequirePermission('support.write')
  async markMessagesAsRead(@Param('id') ticketId: string) {
    return this.supportTicketsService.markMessagesAsRead(ticketId);
  }

  // Category Management

  @Get('categories/all')
  @RequirePermission('support.read')
  async getAllCategories() {
    return this.supportTicketsService.getAllCategories();
  }

  @Post('categories')
  @RequirePermission('support.write')
  async createCategory(@Request() req, @Body() categoryData: CreateTicketCategoryDto) {
    return this.supportTicketsService.createCategory(categoryData, req.user.id);
  }

  @Patch('categories/:id')
  @RequirePermission('support.write')
  async updateCategory(
    @Request() req,
    @Param('id') id: string,
    @Body() updateData: UpdateTicketCategoryDto,
  ) {
    return this.supportTicketsService.updateCategory(id, updateData, req.user.id);
  }

  @Delete('categories/:id')
  @RequirePermission('support.delete')
  async deleteCategory(@Request() req, @Param('id') id: string) {
    return this.supportTicketsService.deleteCategory(id, req.user.id);
  }

  // Response Templates Management

  @Get('templates/all')
  @RequirePermission('support.read')
  async getAllTemplates(@Query('categoryId') categoryId?: string) {
    return this.supportTicketsService.getAllTemplates(categoryId);
  }

  @Post('templates')
  @RequirePermission('support.write')
  async createTemplate(@Request() req, @Body() templateData: CreateTicketTemplateDto) {
    return this.supportTicketsService.createTemplate(req.user.id, templateData);
  }

  @Patch('templates/:id')
  @RequirePermission('support.write')
  async updateTemplate(
    @Request() req,
    @Param('id') id: string,
    @Body() updateData: UpdateTicketTemplateDto,
  ) {
    return this.supportTicketsService.updateTemplate(id, updateData, req.user.id);
  }

  @Delete('templates/:id')
  @RequirePermission('support.delete')
  async deleteTemplate(@Request() req, @Param('id') id: string) {
    return this.supportTicketsService.deleteTemplate(id, req.user.id);
  }

  @Post('templates/:id/use')
  @RequirePermission('support.write')
  async useTemplate(@Param('id') id: string) {
    return this.supportTicketsService.incrementTemplateUsage(id);
  }

  // Utility

  @Post('update-sla-status')
  @RequirePermission('support.write')
  async updateSlaStatus() {
    return this.supportTicketsService.updateSlaBreachedStatus();
  }
}
