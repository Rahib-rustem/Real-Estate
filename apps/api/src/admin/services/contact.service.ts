import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer, TicketCategory, TicketPriority } from '@apartments/database';
import { SupportTicketsAdminService } from './support-tickets-admin.service';

@Injectable()
export class ContactService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(TicketCategory)
    private categoryRepository: Repository<TicketCategory>,
    private supportTicketsService: SupportTicketsAdminService,
  ) {}

  async submitContact(dto: { name: string; email: string; subject: string; message: string }) {
    // Find or create a default "General Inquiry" category
    let category = await this.categoryRepository.findOne({
      where: { slug: 'general-inquiry' },
    });

    if (!category) {
      category = this.categoryRepository.create({
        name: 'General Inquiry',
        slug: 'general-inquiry',
        description: 'General inquiries from contact form',
        color: '#3B82F6',
        displayOrder: 0,
        isActive: true,
      });
      category = await this.categoryRepository.save(category);
    }

    // Find or create customer by email
    // First, try to find by email in profileData
    let customer = await this.customersRepository
      .createQueryBuilder('customer')
      .where("customer.profile_data->>'email' = :email", { email: dto.email })
      .getOne();

    if (!customer) {
      // Create a guest customer with a dummy mobile number
      // Use email hash or timestamp to create unique mobile number
      const dummyMobile = `999${Date.now().toString().slice(-7)}`;
      
      // Check if this dummy mobile already exists
      const existingCustomer = await this.customersRepository.findOne({
        where: { mobileNumber: dummyMobile },
      });

      if (!existingCustomer) {
        customer = this.customersRepository.create({
          mobileNumber: dummyMobile,
          isVerified: false,
          userType: 'owner',
          profileData: {
            firstName: dto.name.split(' ')[0] || dto.name,
            lastName: dto.name.split(' ').slice(1).join(' ') || '',
            email: dto.email,
          },
        });
        customer = await this.customersRepository.save(customer);
      } else {
        // If dummy mobile exists, update the email
        if (!existingCustomer.profileData) {
          existingCustomer.profileData = {};
        }
        existingCustomer.profileData.email = dto.email;
        if (!existingCustomer.profileData.firstName && !existingCustomer.profileData.lastName) {
          existingCustomer.profileData.firstName = dto.name.split(' ')[0] || dto.name;
          existingCustomer.profileData.lastName = dto.name.split(' ').slice(1).join(' ') || '';
        }
        customer = await this.customersRepository.save(existingCustomer);
      }
    } else {
      // Update customer name if not set
      if (!customer.profileData) {
        customer.profileData = {};
      }
      if (!customer.profileData.firstName && !customer.profileData.lastName) {
        customer.profileData.firstName = dto.name.split(' ')[0] || dto.name;
        customer.profileData.lastName = dto.name.split(' ').slice(1).join(' ') || '';
        customer = await this.customersRepository.save(customer);
      }
    }

    // Map subject category to priority and create descriptive subject
    const subjectLower = dto.subject.toLowerCase();
    let priority = TicketPriority.MEDIUM;
    let ticketSubject = dto.subject;

    const subjectMap: Record<string, { subject: string; priority: TicketPriority }> = {
      general: { subject: 'Ümumi sual', priority: TicketPriority.LOW },
      listing: { subject: 'Elan haqqında', priority: TicketPriority.MEDIUM },
      payment: { subject: 'Ödəniş problemi', priority: TicketPriority.HIGH },
      technical: { subject: 'Texniki problem', priority: TicketPriority.HIGH },
      partnership: { subject: 'Əməkdaşlıq', priority: TicketPriority.MEDIUM },
      other: { subject: 'Digər', priority: TicketPriority.LOW },
    };

    if (subjectMap[subjectLower]) {
      ticketSubject = subjectMap[subjectLower].subject;
      priority = subjectMap[subjectLower].priority;
    }

    // Create support ticket
    const ticket = await this.supportTicketsService.createTicket({
      subject: ticketSubject,
      customerId: customer.id,
      categoryId: category.id,
      priority,
      initialMessage: `Ad: ${dto.name}\nEmail: ${dto.email}\n\nMesaj:\n${dto.message}`,
    });

    return {
      message: 'Contact form submitted successfully',
      ticketNumber: ticket.ticketNumber,
    };
  }
}

