import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Agency,
  AgencyMember,
  Customer,
  AgencyJoinRequest,
  JoinRequestStatus,
} from '@apartments/database';

export interface CreateAgencyDto {
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
}

export interface UpdateAgencyDto {
  name?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive?: boolean;
}

@Injectable()
export class AgenciesService {
  constructor(
    @InjectRepository(Agency)
    private agenciesRepository: Repository<Agency>,
    @InjectRepository(AgencyMember)
    private agencyMembersRepository: Repository<AgencyMember>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AgencyJoinRequest)
    private joinRequestsRepository: Repository<AgencyJoinRequest>,
  ) {}

  async create(dto: CreateAgencyDto): Promise<Agency> {
    const agency = this.agenciesRepository.create(dto);
    return this.agenciesRepository.save(agency);
  }

  async findAll(includeInactive = false): Promise<Agency[]> {
    const where = includeInactive ? {} : { isActive: true };
    return this.agenciesRepository.find({
      where,
      relations: ['members', 'members.customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Agency | null> {
    return this.agenciesRepository.findOne({
      where: { id },
      relations: ['members', 'members.customer'],
    });
  }

  async update(id: string, dto: UpdateAgencyDto): Promise<Agency> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    Object.assign(agency, dto);
    return this.agenciesRepository.save(agency);
  }

  async delete(id: string): Promise<void> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    await this.agenciesRepository.remove(agency);
  }

  async addMember(agencyId: string, customerId: string): Promise<AgencyMember> {
    const agency = await this.findOne(agencyId);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Only agents can join agencies
    if (customer.userType !== 'agent') {
      throw new BadRequestException('Only agent users can join agencies');
    }

    // Check if already a member
    const existingMember = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId },
    });

    if (existingMember) {
      if (existingMember.isActive) {
        throw new BadRequestException('Customer is already a member of this agency');
      }
      // Reactivate if previously inactive
      existingMember.isActive = true;
      return this.agencyMembersRepository.save(existingMember);
    }

    const member = this.agencyMembersRepository.create({
      agencyId,
      customerId,
      isActive: true,
    });

    return this.agencyMembersRepository.save(member);
  }

  async removeMember(agencyId: string, customerId: string): Promise<void> {
    const member = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // Soft delete by setting isActive to false
    member.isActive = false;
    await this.agencyMembersRepository.save(member);
  }

  async getAgencyMembers(agencyId: string): Promise<AgencyMember[]> {
    return this.agencyMembersRepository.find({
      where: { agencyId, isActive: true },
      relations: ['customer'],
    });
  }

  async getCustomerAgency(customerId: string): Promise<Agency | null> {
    const member = await this.agencyMembersRepository.findOne({
      where: { customerId, isActive: true },
      relations: ['agency'],
    });

    return member?.agency || null;
  }

  async getAgentUsers(includeJoined = false): Promise<Customer[]> {
    const query = this.customersRepository
      .createQueryBuilder('customer')
      .where('customer.user_type = :userType', { userType: 'agent' });

    if (!includeJoined) {
      // Only return agents who haven't joined any agency
      query
        .leftJoin('customer.agencyMemberships', 'membership')
        .andWhere('membership.id IS NULL OR membership.is_active = false');
    }

    return query.getMany();
  }

  // Search agents by mobile number (for agencies to find and send join requests)
  async searchAgentsByMobile(mobileNumber: string): Promise<Customer | null> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const customer = await this.customersRepository.findOne({
      where: { mobileNumber: normalizedMobile, userType: 'agent' },
    });
    return customer;
  }

  // Send join request from agency to agent
  async sendJoinRequest(
    agencyId: string,
    customerId: string,
    message?: string,
  ): Promise<AgencyJoinRequest> {
    const agency = await this.findOne(agencyId);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Only agents can receive join requests
    if (customer.userType !== 'agent') {
      throw new BadRequestException('Only agent users can receive join requests');
    }

    // Check if already a member
    const existingMember = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId, isActive: true },
    });
    if (existingMember) {
      throw new BadRequestException('Customer is already a member of this agency');
    }

    // Check if there's already a pending request
    const existingRequest = await this.joinRequestsRepository.findOne({
      where: { agencyId, customerId, status: JoinRequestStatus.PENDING },
    });
    if (existingRequest) {
      throw new BadRequestException('A pending join request already exists');
    }

    const request = this.joinRequestsRepository.create({
      agencyId,
      customerId,
      status: JoinRequestStatus.PENDING,
      message,
    });

    return this.joinRequestsRepository.save(request);
  }

  // Get join requests for an agent
  async getAgentJoinRequests(customerId: string): Promise<AgencyJoinRequest[]> {
    console.log('[AgenciesService] getAgentJoinRequests called for customerId:', customerId);

    const requests = await this.joinRequestsRepository.find({
      where: { customerId, status: JoinRequestStatus.PENDING },
      relations: ['agency'],
      order: { createdAt: 'DESC' },
    });

    console.log(
      '[AgenciesService] Found',
      requests.length,
      'pending join requests for customer',
      customerId,
    );
    return requests;
  }

  // Approve join request (agent approves agency's request)
  async approveJoinRequest(requestId: string, customerId: string): Promise<AgencyMember> {
    const request = await this.joinRequestsRepository.findOne({
      where: { id: requestId, customerId },
      relations: ['agency'],
    });

    if (!request) {
      throw new NotFoundException('Join request not found');
    }

    if (request.status !== JoinRequestStatus.PENDING) {
      throw new BadRequestException('Join request is no longer pending');
    }

    // Update request status
    request.status = JoinRequestStatus.APPROVED;
    await this.joinRequestsRepository.save(request);

    // Create agency membership
    const member = this.agencyMembersRepository.create({
      agencyId: request.agencyId,
      customerId: request.customerId,
      isActive: true,
    });

    return this.agencyMembersRepository.save(member);
  }

  // Reject join request
  async rejectJoinRequest(requestId: string, customerId: string): Promise<void> {
    const request = await this.joinRequestsRepository.findOne({
      where: { id: requestId, customerId },
    });

    if (!request) {
      throw new NotFoundException('Join request not found');
    }

    if (request.status !== JoinRequestStatus.PENDING) {
      throw new BadRequestException('Join request is no longer pending');
    }

    request.status = JoinRequestStatus.REJECTED;
    await this.joinRequestsRepository.save(request);
  }

  // Get pending join requests for an agency
  async getAgencyPendingRequests(agencyId: string): Promise<AgencyJoinRequest[]> {
    return this.joinRequestsRepository.find({
      where: { agencyId, status: JoinRequestStatus.PENDING },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }
}
