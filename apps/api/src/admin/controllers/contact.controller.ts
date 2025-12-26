import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ContactService } from '../services/contact.service';
import { Public } from '../../auth/decorators/public.decorator';
import { CreateContactDto } from '../dto/create-contact.dto';

@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a contact form message' })
  @ApiResponse({
    status: 201,
    description: 'Contact message submitted successfully',
  })
  async submitContact(@Body() dto: CreateContactDto) {
    return this.contactService.submitContact(dto);
  }
}

