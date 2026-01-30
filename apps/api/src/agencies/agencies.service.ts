import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Agency,
  AgencyMember,
  Customer,
  AgencyJoinRequest,
  JoinRequestStatus,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
  EntityStatus,
} from '@apartments/database';
import { AuditLogService } from '../audit/audit-log.service';
import { Request } from 'express';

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
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateAgencyDto, adminUserId?: string, request?: Request): Promise<Agency> {
    const agency = this.agenciesRepository.create(dto);
    const savedAgency = await this.agenciesRepository.save(agency);

    // Log audit entry
    if (adminUserId) {
      try {
        await this.auditLogService.logCreate(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          savedAgency.id,
          {
            name: savedAgency.name,
            description: savedAgency.description,
            isActive: savedAgency.isActive,
          },
          {
            entityName: savedAgency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency creation to audit log:', error);
      }
    }

    return savedAgency;
  }

  async findAll(includeInactive = false): Promise<Agency[]> {
    // Use raw SQL query to completely avoid TypeORM metadata cache issues with slug column
    const whereClause = includeInactive ? '' : 'WHERE a.is_active = true';

    const agenciesData = await this.agenciesRepository.manager.query(`
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        a.owner_id as "ownerId",
        a.entity_status as "entityStatus",
        a.created_at as "createdAt",
        a.updated_at as "updatedAt"
      FROM agencies a
      ${whereClause}
      ORDER BY a.created_at DESC
    `);

    // Load members separately using raw query to avoid slug issue
    const agencyIds = agenciesData.map((a: any) => a.id);
    let membersData: any[] = [];
    if (agencyIds.length > 0) {
      membersData = await this.agenciesRepository.manager.query(
        `
        SELECT 
          m.id,
          m.agency_id as "agencyId",
          m.customer_id as "customerId",
          m.is_active as "isActive",
          c.id as "customer_id",
          c.mobile_number as "customer_mobileNumber",
          c.is_verified as "customer_isVerified",
          c.profile_data as "customer_profileData",
          c.user_type as "customer_userType"
        FROM agency_members m
        LEFT JOIN customers c ON m.customer_id = c.id
        WHERE m.agency_id = ANY($1) AND m.is_active = true
      `,
        [agencyIds],
      );
    }

    // Map data to Agency entities manually
    const result: Agency[] = agenciesData.map((agencyRow: any) => {
      const agency = this.agenciesRepository.create({
        id: agencyRow.id,
        name: agencyRow.name,
        description: agencyRow.description,
        logoUrl: agencyRow.logoUrl,
        bannerUrl: agencyRow.bannerUrl,
        address: agencyRow.address,
        workingHours: agencyRow.workingHours,
        isActive: agencyRow.isActive,
        ownerId: agencyRow.ownerId,
        entityStatus: agencyRow.entityStatus,
        createdAt: agencyRow.createdAt,
        updatedAt: agencyRow.updatedAt,
        members: membersData
          .filter((m: any) => m.agencyId === agencyRow.id)
          .map((m: any) => ({
            id: m.id,
            agencyId: m.agencyId,
            customerId: m.customerId,
            isActive: m.isActive,
            customer: m.customer_id
              ? {
                  id: m.customer_id,
                  mobileNumber: m.customer_mobileNumber,
                  isVerified: m.customer_isVerified,
                  profileData: m.customer_profileData,
                  userType: m.customer_userType,
                }
              : null,
          })),
      });
      return agency;
    });

    return result;
  }

  async findOne(id: string): Promise<Agency | null> {
    // Use raw SQL query to avoid TypeORM metadata cache issues with slug column
    const agencyData = await this.agenciesRepository.manager.query(
      `
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        a.owner_id as "ownerId",
        a.entity_status as "entityStatus",
        a.created_at as "createdAt",
        a.updated_at as "updatedAt"
      FROM agencies a
      WHERE a.id = $1
    `,
      [id],
    );

    if (agencyData.length === 0) {
      return null;
    }

    const agencyRow = agencyData[0];

    // Load members separately using raw query to avoid slug issue
    const membersData = await this.agenciesRepository.manager.query(
      `
      SELECT
        m.id,
        m.agency_id as "agencyId",
        m.customer_id as "customerId",
        m.is_active as "isActive",
        c.id as "customer_id",
        c.mobile_number as "customer_mobileNumber",
        c.is_verified as "customer_isVerified",
        c.profile_data as "customer_profileData",
        c.user_type as "customer_userType"
      FROM agency_members m
      LEFT JOIN customers c ON m.customer_id = c.id
      WHERE m.agency_id = $1 AND m.is_active = true
    `,
      [id],
    );

    // Map data to Agency entity manually
    const agency = this.agenciesRepository.create({
      id: agencyRow.id,
      name: agencyRow.name,
      description: agencyRow.description,
      logoUrl: agencyRow.logoUrl,
      bannerUrl: agencyRow.bannerUrl,
      address: agencyRow.address,
      workingHours: agencyRow.workingHours,
      isActive: agencyRow.isActive,
      ownerId: agencyRow.ownerId,
      entityStatus: agencyRow.entityStatus,
      createdAt: agencyRow.createdAt,
      updatedAt: agencyRow.updatedAt,
      members: membersData.map((m: any) => ({
        id: m.id,
        agencyId: m.agencyId,
        customerId: m.customerId,
        isActive: m.isActive,
        customer: m.customer_id
          ? {
              id: m.customer_id,
              mobileNumber: m.customer_mobileNumber,
              isVerified: m.customer_isVerified,
              profileData: m.customer_profileData,
              userType: m.customer_userType,
            }
          : null,
      })),
    });

    return agency;
  }

  async update(id: string, dto: UpdateAgencyDto, adminUserId?: string, request?: Request): Promise<Agency> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    // Track changes for audit log
    const before = {
      name: agency.name,
      description: agency.description,
      logoUrl: agency.logoUrl,
      bannerUrl: agency.bannerUrl,
      address: agency.address,
      workingHours: agency.workingHours,
      isActive: agency.isActive,
    };

    Object.assign(agency, dto);

    // Auto-update entityStatus: when admin saves a draft agency that has an owner,
    // automatically change status to pending_review so user can preview and publish
    // This eliminates the need for a separate "Hazırdır" button
    if (agency.ownerId && agency.entityStatus === EntityStatus.DRAFT) {
      agency.entityStatus = EntityStatus.PENDING_REVIEW;
      console.log(`[Agency] Auto-updated entityStatus to pending_review for agency ${id} (owner: ${agency.ownerId})`);
    }

    const updatedAgency = await this.agenciesRepository.save(agency);

    // Log audit entry
    if (adminUserId) {
      try {
        const after = {
          name: updatedAgency.name,
          description: updatedAgency.description,
          logoUrl: updatedAgency.logoUrl,
          bannerUrl: updatedAgency.bannerUrl,
          address: updatedAgency.address,
          workingHours: updatedAgency.workingHours,
          isActive: updatedAgency.isActive,
        };

        // Determine which fields changed
        const changedFields: string[] = [];
        Object.keys(dto).forEach((key) => {
          if (before[key as keyof typeof before] !== after[key as keyof typeof after]) {
            changedFields.push(key);
          }
        });

        await this.auditLogService.logUpdate(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          updatedAgency.id,
          {
            before,
            after,
            fields: changedFields,
          },
          {
            entityName: updatedAgency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency update to audit log:', error);
      }
    }

    return updatedAgency;
  }

  async delete(id: string, adminUserId?: string, request?: Request): Promise<void> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    // Log audit entry before deletion
    if (adminUserId) {
      try {
        await this.auditLogService.logDelete(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          agency.id,
          {
            name: agency.name,
            description: agency.description,
            isActive: agency.isActive,
          },
          {
            entityName: agency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency deletion to audit log:', error);
      }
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

    // Auto-upgrade user to 'agent' type when added to an agency
    if (customer.userType !== 'agent') {
      console.log(`[AgenciesService] Upgrading user ${customer.mobileNumber} from '${customer.userType}' to 'agent' (direct add)`);
      customer.userType = 'agent';
      await this.customersRepository.save(customer);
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

    console.log(`[AgenciesService] User ${customer.mobileNumber} added directly to agency ${agency.name}`);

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

  /**
   * Get all active members from all active agencies in a single query
   * Optimized for performance to avoid N+1 queries
   */
  async getAllActiveAgencyMembers(): Promise<string[]> {
    const members = await this.agencyMembersRepository
      .createQueryBuilder('member')
      .innerJoin('member.agency', 'agency', 'agency.isActive = :isActive', { isActive: true })
      .where('member.isActive = :isActive', { isActive: true })
      .select('member.customerId', 'customerId')
      .getRawMany();

    return members.map((m) => m.customerId);
  }

  async getCustomerAgency(customerId: string): Promise<Agency | null> {
    try {
      const member = await this.agencyMembersRepository
        .createQueryBuilder('member')
        .leftJoinAndSelect('member.agency', 'agency')
        .select([
          'member.id',
          'member.agencyId',
          'member.customerId',
          'member.isActive',
          'agency.id',
          'agency.name',
          'agency.description',
          'agency.logoUrl',
          'agency.bannerUrl',
          'agency.address',
          'agency.workingHours',
          'agency.isActive',
        ])
        .where('member.customerId = :customerId', { customerId })
        .andWhere('member.isActive = :isActive', { isActive: true })
        .getOne();

      if (!member || !member.agency) {
        console.log(
          '[AgenciesService] No active agency membership found for customer:',
          customerId,
        );
        return null;
      }

      console.log(
        '[AgenciesService] Found agency for customer:',
        customerId,
        'Agency:',
        member.agency.name,
        'Active:',
        member.agency.isActive,
      );
      return member.agency;
    } catch (error) {
      console.error('[AgenciesService] Error fetching customer agency:', customerId, error);
      return null;
    }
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

  // Search users by mobile number (for agencies to find and send join requests)
  // Now searches ANY user, not just agents - user will become agent when they approve
  async searchAgentsByMobile(mobileNumber: string): Promise<Customer | null> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const customer = await this.customersRepository.findOne({
      where: { mobileNumber: normalizedMobile },
    });
    return customer;
  }

  // Send join request from agency to any user
  // User will become agent when they approve the request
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

    // No longer require user to be agent - they will become agent when they approve
    // This allows admin to send requests to any user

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

    console.log(`[AgenciesService] Join request sent to user ${customer.mobileNumber} (userType: ${customer.userType}) for agency ${agency.name}`);

    return this.joinRequestsRepository.save(request);
  }

  // Get join requests for an agent
  async getAgentJoinRequests(customerId: string): Promise<AgencyJoinRequest[]> {
    console.log('[AgenciesService] getAgentJoinRequests called for customerId:', customerId);

    const requests = await this.joinRequestsRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.agency', 'agency')
      .where('request.customerId = :customerId', { customerId })
      .andWhere('request.status = :status', { status: JoinRequestStatus.PENDING })
      .orderBy('request.createdAt', 'DESC')
      .getMany();

    console.log(
      '[AgenciesService] Found',
      requests.length,
      'pending join requests for customer',
      customerId,
    );
    return requests;
  }

  // Approve join request (user approves agency's request and becomes agent)
  async approveJoinRequest(requestId: string, customerId: string): Promise<AgencyMember> {
    const request = await this.joinRequestsRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.agency', 'agency')
      .where('request.id = :requestId', { requestId })
      .andWhere('request.customerId = :customerId', { customerId })
      .getOne();

    if (!request) {
      throw new NotFoundException('Join request not found');
    }

    if (request.status !== JoinRequestStatus.PENDING) {
      throw new BadRequestException('Join request is no longer pending');
    }

    // Get customer and upgrade to agent if not already
    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Auto-upgrade user to 'agent' type when they approve joining an agency
    if (customer.userType !== 'agent') {
      console.log(`[AgenciesService] Upgrading user ${customer.mobileNumber} from '${customer.userType}' to 'agent'`);
      customer.userType = 'agent';
      await this.customersRepository.save(customer);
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

    console.log(`[AgenciesService] User ${customer.mobileNumber} joined agency ${request.agency?.name || request.agencyId}`);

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

  /**
   * Get top agencies by active listing count for homepage
   */
  async getTopAgencies(limit: number = 12): Promise<any[]> {
    // Get top agencies with listing count using raw SQL
    const topAgencies = await this.agenciesRepository.manager.query(`
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        COUNT(DISTINCT l.id) as "listingCount",
        COUNT(DISTINCT m.customer_id) as "memberCount"
      FROM agencies a
      LEFT JOIN agency_members m ON a.id = m.agency_id AND m.is_active = true
      LEFT JOIN listings l ON m.customer_id = l.owner_id AND l.status = 'published'
      WHERE a.is_active = true
      GROUP BY a.id, a.name, a.description, a.logo_url, a.banner_url, a.address, a.working_hours, a.is_active
      HAVING COUNT(DISTINCT l.id) > 0
      ORDER BY "listingCount" DESC, a.created_at DESC
      LIMIT $1
    `, [limit]);

    return topAgencies.map((agency: any) => ({
      id: agency.id,
      name: agency.name,
      description: agency.description,
      logoUrl: agency.logoUrl,
      bannerUrl: agency.bannerUrl,
      address: agency.address,
      workingHours: agency.workingHours,
      isActive: agency.isActive,
      listingCount: parseInt(agency.listingCount, 10),
      memberCount: parseInt(agency.memberCount, 10),
    }));
  }
}
