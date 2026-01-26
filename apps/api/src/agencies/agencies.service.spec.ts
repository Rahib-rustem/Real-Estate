import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { AgenciesService } from './agencies.service';
import { Agency, AgencyMember, Customer, AgencyJoinRequest } from '@apartments/database';
import { AuditLogService } from '../audit/audit-log.service';
import { createMockRepository, mockAuditLogService } from '../../test/utils/test-utils';

describe('AgenciesService', () => {
  let service: AgenciesService;
  let agenciesRepository: ReturnType<typeof createMockRepository>;
  let agencyMembersRepository: ReturnType<typeof createMockRepository>;
  let customersRepository: ReturnType<typeof createMockRepository>;
  let joinRequestsRepository: ReturnType<typeof createMockRepository>;
  let auditLogService: jest.Mocked<AuditLogService>;

  const adminUserId = 'admin-1';
  const agencyId = 'agency-1';
  const customerId = 'customer-1';

  beforeEach(async () => {
    agenciesRepository = createMockRepository();
    agencyMembersRepository = createMockRepository();
    customersRepository = createMockRepository();
    joinRequestsRepository = createMockRepository();

    // Mock manager.query for raw SQL queries
    const mockManager = {
      query: jest.fn().mockResolvedValue([]),
    };
    agenciesRepository.manager = mockManager as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgenciesService,
        { provide: getRepositoryToken(Agency), useValue: agenciesRepository },
        { provide: getRepositoryToken(AgencyMember), useValue: agencyMembersRepository },
        { provide: getRepositoryToken(Customer), useValue: customersRepository },
        { provide: getRepositoryToken(AgencyJoinRequest), useValue: joinRequestsRepository },
        { provide: AuditLogService, useValue: mockAuditLogService },
      ],
    }).compile();

    service = module.get<AgenciesService>(AgenciesService);
    auditLogService = module.get(AuditLogService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('create', () => {
    const createDto = {
      name: 'Test Agency',
      description: 'Test description',
      logoUrl: 'https://example.com/logo.png',
      address: 'Bakı, Nəsimi',
    };

    it('should create agency successfully', async () => {
      const mockAgency = {
        id: agencyId,
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.save.mockResolvedValue(mockAgency);

      const result = await service.create(createDto);

      expect(result.id).toBe(agencyId);
      expect(result.name).toBe(createDto.name);
      expect(agenciesRepository.create).toHaveBeenCalledWith(createDto);
      expect(agenciesRepository.save).toHaveBeenCalled();
    });

    it('should log audit entry when adminUserId provided', async () => {
      const mockAgency = {
        id: agencyId,
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.save.mockResolvedValue(mockAgency);
      auditLogService.logCreate.mockResolvedValue({ id: 'audit-1' } as any);

      await service.create(createDto, adminUserId);

      expect(auditLogService.logCreate).toHaveBeenCalled();
    });

    it('should not log audit entry when adminUserId not provided', async () => {
      const mockAgency = {
        id: agencyId,
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.save.mockResolvedValue(mockAgency);

      await service.create(createDto);

      expect(auditLogService.logCreate).not.toHaveBeenCalled();
    });

    it('should handle audit log errors gracefully', async () => {
      const mockAgency = {
        id: agencyId,
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.save.mockResolvedValue(mockAgency);
      auditLogService.logCreate.mockRejectedValue(new Error('Audit error'));

      // Should not throw
      const result = await service.create(createDto, adminUserId);

      expect(result).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('should return all active agencies', async () => {
      const mockAgenciesData = [
        {
          id: 'agency-1',
          name: 'Agency 1',
          description: 'Description 1',
          logoUrl: 'logo1.png',
          bannerUrl: null,
          address: 'Bakı',
          workingHours: '9-18',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'agency-2',
          name: 'Agency 2',
          description: 'Description 2',
          logoUrl: null,
          bannerUrl: null,
          address: null,
          workingHours: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const mockMembersData: any[] = [];

      agenciesRepository.manager.query
        .mockResolvedValueOnce(mockAgenciesData) // Agencies query
        .mockResolvedValueOnce(mockMembersData); // Members query

      const result = await service.findAll();

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Agency 1');
      expect(result[1].name).toBe('Agency 2');
    });

    it('should include inactive agencies when flag set', async () => {
      const mockAgenciesData = [
        {
          id: 'agency-1',
          name: 'Agency 1',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'agency-2',
          name: 'Agency 2',
          isActive: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const mockMembersData: any[] = [];

      agenciesRepository.manager.query
        .mockResolvedValueOnce(mockAgenciesData)
        .mockResolvedValueOnce(mockMembersData);

      const result = await service.findAll(true);

      expect(result).toHaveLength(2);
    });

    it('should load agency members', async () => {
      const mockAgenciesData = [
        {
          id: 'agency-1',
          name: 'Agency 1',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const mockMembersData = [
        {
          id: 'member-1',
          agencyId: 'agency-1',
          customerId: 'customer-1',
          isActive: true,
          customer_id: 'customer-1',
          customer_mobileNumber: '994501234567',
          customer_isVerified: true,
          customer_profileData: { firstName: 'John' },
          customer_userType: 'agent',
        },
      ];

      agenciesRepository.manager.query
        .mockResolvedValueOnce(mockAgenciesData)
        .mockResolvedValueOnce(mockMembersData);

      const result = await service.findAll();

      expect(result[0].members).toHaveLength(1);
      expect(result[0].members[0].customerId).toBe('customer-1');
    });

    it('should return empty array when no agencies', async () => {
      agenciesRepository.manager.query
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return agency by ID', async () => {
      const mockAgencyData = [
        {
          id: agencyId,
          name: 'Test Agency',
          description: 'Test',
          logoUrl: null,
          bannerUrl: null,
          address: null,
          workingHours: null,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const mockMembersData: any[] = [];

      agenciesRepository.manager.query
        .mockResolvedValueOnce(mockAgencyData)
        .mockResolvedValueOnce(mockMembersData);

      const result = await service.findOne(agencyId);

      expect(result).toBeDefined();
      expect(result?.id).toBe(agencyId);
      expect(result?.name).toBe('Test Agency');
    });

    it('should return null when agency not found', async () => {
      agenciesRepository.manager.query
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await service.findOne('non-existent');

      expect(result).toBeNull();
    });

    it('should load agency members', async () => {
      const mockAgencyData = [
        {
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const mockMembersData = [
        {
          id: 'member-1',
          agencyId,
          customerId: 'customer-1',
          isActive: true,
          customer_id: 'customer-1',
          customer_mobileNumber: '994501234567',
          customer_isVerified: true,
          customer_profileData: null,
          customer_userType: 'agent',
        },
      ];

      agenciesRepository.manager.query
        .mockResolvedValueOnce(mockAgencyData)
        .mockResolvedValueOnce(mockMembersData);

      const result = await service.findOne(agencyId);

      expect(result?.members).toHaveLength(1);
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Updated Agency',
      description: 'Updated description',
    };

    it('should update agency successfully', async () => {
      const existingAgency = {
        id: agencyId,
        name: 'Original Agency',
        description: 'Original',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedAgency = {
        ...existingAgency,
        ...updateDto,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Original Agency',
          description: 'Original',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(existingAgency as any);
      agenciesRepository.save.mockResolvedValue(updatedAgency as any);

      const result = await service.update(agencyId, updateDto);

      expect(result.name).toBe(updateDto.name);
      expect(result.description).toBe(updateDto.description);
    });

    it('should throw NotFoundException when agency not found', async () => {
      agenciesRepository.manager.query.mockResolvedValueOnce([]);

      await expect(service.update('non-existent', updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should log audit entry when adminUserId provided', async () => {
      const existingAgency = {
        id: agencyId,
        name: 'Original',
        description: 'Original',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Original',
          description: 'Original',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(existingAgency as any);
      agenciesRepository.save.mockResolvedValue({ ...existingAgency, ...updateDto } as any);
      auditLogService.logUpdate.mockResolvedValue({ id: 'audit-1' } as any);

      await service.update(agencyId, updateDto, adminUserId);

      expect(auditLogService.logUpdate).toHaveBeenCalled();
    });

    it('should track changed fields in audit log', async () => {
      const existingAgency = {
        id: agencyId,
        name: 'Original',
        description: 'Original',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Original',
          description: 'Original',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(existingAgency as any);
      agenciesRepository.save.mockResolvedValue({ ...existingAgency, name: 'Updated' } as any);
      auditLogService.logUpdate.mockResolvedValue({ id: 'audit-1' } as any);

      await service.update(agencyId, { name: 'Updated' }, adminUserId);

      expect(auditLogService.logUpdate).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        adminUserId,
        'agency',
        agencyId,
        expect.objectContaining({
          fields: expect.arrayContaining(['name']),
        }),
        expect.any(Object),
      );
    });
  });

  describe('delete', () => {
    it('should delete agency successfully', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        description: 'Test',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          description: 'Test',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.remove.mockResolvedValue(mockAgency as any);

      await service.delete(agencyId);

      expect(agenciesRepository.remove).toHaveBeenCalled();
    });

    it('should throw NotFoundException when agency not found', async () => {
      agenciesRepository.manager.query.mockResolvedValueOnce([]);

      await expect(service.delete('non-existent')).rejects.toThrow(NotFoundException);
    });

    it('should log audit entry before deletion', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        description: 'Test',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          description: 'Test',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      agenciesRepository.remove.mockResolvedValue(mockAgency as any);
      auditLogService.logDelete.mockResolvedValue({ id: 'audit-1' } as any);

      await service.delete(agencyId, adminUserId);

      expect(auditLogService.logDelete).toHaveBeenCalled();
    });
  });

  describe('addMember', () => {
    it('should add member to agency', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        isActive: true,
      };
      const mockCustomer = {
        id: customerId,
        userType: 'agent' as const,
        mobileNumber: '994501234567',
      };
      const mockMember = {
        id: 'member-1',
        agencyId,
        customerId,
        isActive: true,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      customersRepository.findOne.mockResolvedValue(mockCustomer as any);
      agencyMembersRepository.findOne.mockResolvedValue(null);
      agencyMembersRepository.create.mockReturnValue(mockMember as any);
      agencyMembersRepository.save.mockResolvedValue(mockMember);

      const result = await service.addMember(agencyId, customerId);

      expect(result.agencyId).toBe(agencyId);
      expect(result.customerId).toBe(customerId);
      expect(result.isActive).toBe(true);
    });

    it('should throw NotFoundException when agency not found', async () => {
      agenciesRepository.manager.query.mockResolvedValueOnce([]);

      await expect(service.addMember('non-existent', customerId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when customer not found', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        isActive: true,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      customersRepository.findOne.mockResolvedValue(null);

      await expect(service.addMember(agencyId, 'non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException for non-agent users', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        isActive: true,
      };
      const mockCustomer = {
        id: customerId,
        userType: 'owner' as const,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      customersRepository.findOne.mockResolvedValue(mockCustomer as any);

      await expect(service.addMember(agencyId, customerId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when already a member', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        isActive: true,
      };
      const mockCustomer = {
        id: customerId,
        userType: 'agent' as const,
      };
      const existingMember = {
        id: 'member-1',
        agencyId,
        customerId,
        isActive: true,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      customersRepository.findOne.mockResolvedValue(mockCustomer as any);
      agencyMembersRepository.findOne.mockResolvedValue(existingMember as any);

      await expect(service.addMember(agencyId, customerId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reactivate inactive member', async () => {
      const mockAgency = {
        id: agencyId,
        name: 'Test Agency',
        isActive: true,
      };
      const mockCustomer = {
        id: customerId,
        userType: 'agent' as const,
      };
      const inactiveMember = {
        id: 'member-1',
        agencyId,
        customerId,
        isActive: false,
      };

      agenciesRepository.manager.query
        .mockResolvedValueOnce([{
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        }])
        .mockResolvedValueOnce([]);
      agenciesRepository.create.mockReturnValue(mockAgency as any);
      customersRepository.findOne.mockResolvedValue(mockCustomer as any);
      agencyMembersRepository.findOne.mockResolvedValue(inactiveMember as any);
      agencyMembersRepository.save.mockResolvedValue({
        ...inactiveMember,
        isActive: true,
      });

      const result = await service.addMember(agencyId, customerId);

      expect(result.isActive).toBe(true);
      expect(agencyMembersRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: true }),
      );
    });
  });

  describe('removeMember', () => {
    it('should remove member from agency', async () => {
      const mockMember = {
        id: 'member-1',
        agencyId,
        customerId,
        isActive: true,
      };

      agencyMembersRepository.findOne.mockResolvedValue(mockMember as any);
      agencyMembersRepository.save.mockResolvedValue({
        ...mockMember,
        isActive: false,
      });

      await service.removeMember(agencyId, customerId);

      expect(agencyMembersRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: false }),
      );
    });

    it('should throw NotFoundException when member not found', async () => {
      agencyMembersRepository.findOne.mockResolvedValue(null);

      await expect(service.removeMember(agencyId, customerId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getAgencyMembers', () => {
    it('should return active members', async () => {
      const mockMembers = [
        {
          id: 'member-1',
          agencyId,
          customerId: 'customer-1',
          isActive: true,
          customer: { id: 'customer-1' },
        },
        {
          id: 'member-2',
          agencyId,
          customerId: 'customer-2',
          isActive: true,
          customer: { id: 'customer-2' },
        },
      ];

      agencyMembersRepository.find.mockResolvedValue(mockMembers as any);

      const result = await service.getAgencyMembers(agencyId);

      expect(result).toHaveLength(2);
      expect(agencyMembersRepository.find).toHaveBeenCalledWith({
        where: { agencyId, isActive: true },
        relations: ['customer'],
      });
    });

    it('should return empty array when no members', async () => {
      agencyMembersRepository.find.mockResolvedValue([]);

      const result = await service.getAgencyMembers(agencyId);

      expect(result).toEqual([]);
    });
  });

  describe('getAllActiveAgencyMembers', () => {
    it('should return customer IDs of all active members', async () => {
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          { customerId: 'customer-1' },
          { customerId: 'customer-2' },
        ]),
      };
      agencyMembersRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getAllActiveAgencyMembers();

      expect(result).toEqual(['customer-1', 'customer-2']);
      expect(mockQueryBuilder.innerJoin).toHaveBeenCalled();
      expect(mockQueryBuilder.where).toHaveBeenCalled();
    });

    it('should return empty array when no active members', async () => {
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      };
      agencyMembersRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getAllActiveAgencyMembers();

      expect(result).toEqual([]);
    });
  });

  describe('getCustomerAgency', () => {
    it('should return agency for customer', async () => {
      const mockMember = {
        id: 'member-1',
        agencyId,
        customerId,
        isActive: true,
        agency: {
          id: agencyId,
          name: 'Test Agency',
          isActive: true,
        },
      };

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockMember),
      };
      agencyMembersRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getCustomerAgency(customerId);

      expect(result).toBeDefined();
      expect(result?.id).toBe(agencyId);
      expect(result?.name).toBe('Test Agency');
    });

    it('should return null when customer has no agency', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      agencyMembersRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getCustomerAgency(customerId);

      expect(result).toBeNull();
    });

    it('should return null when member is inactive', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      agencyMembersRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getCustomerAgency(customerId);

      expect(result).toBeNull();
    });
  });
});
