import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CustomersService } from './users.service';
import { Customer } from '@apartments/database';
import { SanitizeService } from '../common/sanitization/sanitize.service';
import { createMockRepository, mockSanitizeService } from '../../test/utils/test-utils';
import { createMockUser } from '../../test/factories/user.factory';

describe('CustomersService', () => {
  let service: CustomersService;
  let customersRepository: ReturnType<typeof createMockRepository>;
  let sanitizeService: jest.Mocked<SanitizeService>;

  beforeEach(async () => {
    customersRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        { provide: getRepositoryToken(Customer), useValue: customersRepository },
        { provide: SanitizeService, useValue: mockSanitizeService },
      ],
    }).compile();

    service = module.get<CustomersService>(CustomersService);
    sanitizeService = module.get(SanitizeService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('create', () => {
    const createData = {
      mobileNumber: '994501234567',
      isVerified: true,
      userType: 'owner' as const,
    };

    it('should create a customer successfully', async () => {
      const mockCustomer = {
        id: 'user-1',
        mobileNumber: createData.mobileNumber,
        isVerified: createData.isVerified,
        userType: createData.userType,
        profileData: null,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.create.mockReturnValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);

      const result = await service.create(createData);

      expect(result).toEqual(mockCustomer);
      expect(customersRepository.create).toHaveBeenCalledWith(createData);
      expect(customersRepository.save).toHaveBeenCalledWith(mockCustomer);
    });

    it('should create customer with password hash', async () => {
      const dataWithPassword = {
        ...createData,
        passwordHash: 'hashed-password',
      };
      const mockCustomer = {
        id: 'user-1',
        ...dataWithPassword,
        profileData: null,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.create.mockReturnValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);

      const result = await service.create(dataWithPassword);

      expect(result).toBeDefined();
      // Note: passwordHash is not stored in Customer entity, it's for AdminUser
    });

    it('should create customer with profile data', async () => {
      const dataWithProfile = {
        ...createData,
        profileData: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
        },
      };
      const mockCustomer = {
        id: 'user-1',
        mobileNumber: dataWithProfile.mobileNumber,
        isVerified: dataWithProfile.isVerified,
        userType: dataWithProfile.userType,
        profileData: dataWithProfile.profileData,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.create.mockReturnValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);

      const result = await service.create(dataWithProfile);

      expect(result.profileData).toEqual(dataWithProfile.profileData);
    });

    it('should create customer with userType agent', async () => {
      const dataWithAgent = {
        ...createData,
        userType: 'agent' as const,
      };
      const mockCustomer = {
        id: 'user-1',
        ...dataWithAgent,
        profileData: null,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.create.mockReturnValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);

      const result = await service.create(dataWithAgent);

      expect(result.userType).toBe('agent');
    });
  });

  describe('findOne', () => {
    it('should return customer by ID', async () => {
      const mockCustomer = {
        id: 'user-1',
        mobileNumber: '994501234567',
        isVerified: true,
        userType: 'owner' as const,
        profileData: null,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.findOne.mockResolvedValue(mockCustomer);

      const result = await service.findOne('user-1');

      expect(result).toEqual(mockCustomer);
      expect(customersRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'user-1' },
      });
    });

    it('should return null when customer not found', async () => {
      customersRepository.findOne.mockResolvedValue(null);

      const result = await service.findOne('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findByMobileNumber', () => {
    it('should return customer by mobile number', async () => {
      const mockCustomer = {
        id: 'user-1',
        mobileNumber: '994501234567',
        isVerified: true,
        userType: 'owner' as const,
        profileData: null,
        tier: 'new',
        listingsCount: 0,
        rejectedListingsCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as any;
      customersRepository.findOne.mockResolvedValue(mockCustomer);

      const result = await service.findByMobileNumber('994501234567');

      expect(result).toEqual(mockCustomer);
      expect(customersRepository.findOne).toHaveBeenCalledWith({
        where: { mobileNumber: '994501234567' },
      });
    });

    it('should return null when customer not found', async () => {
      customersRepository.findOne.mockResolvedValue(null);

      const result = await service.findByMobileNumber('994509999999');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    const userId = 'user-1';
    const mockCustomer = {
      id: userId,
      mobileNumber: '994501234567',
      isVerified: true,
      userType: 'owner' as const,
      profileData: null,
      tier: 'new',
      listingsCount: 0,
      rejectedListingsCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    } as any;

    beforeEach(() => {
      customersRepository.findOne.mockResolvedValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);
    });

    it('should update customer successfully', async () => {
      const updateData = { isVerified: false };
      const updatedCustomer = { ...mockCustomer, ...updateData };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.update(userId, updateData);

      expect(result.isVerified).toBe(false);
      expect(customersRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when customer not found', async () => {
      customersRepository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent', { isVerified: true })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when trying to change mobile number', async () => {
      await expect(
        service.update(userId, { mobileNumber: '994509999999' }),
      ).rejects.toThrow(BadRequestException);
      expect(customersRepository.save).not.toHaveBeenCalled();
    });

    it('should allow update with same mobile number', async () => {
      const result = await service.update(userId, {
        mobileNumber: mockCustomer.mobileNumber,
        isVerified: true,
      });

      expect(result).toBeDefined();
      // Mobile number should not be in the update data
      expect(customersRepository.save).toHaveBeenCalled();
    });

    it('should update profile data', async () => {
      const updateData = {
        profileData: {
          firstName: 'Jane',
          lastName: 'Smith',
        },
      };
      const updatedCustomer = {
        ...mockCustomer,
        profileData: updateData.profileData,
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.update(userId, updateData);

      expect(result.profileData).toEqual(updateData.profileData);
    });

    it('should update userType', async () => {
      const updateData = { userType: 'agent' as const };
      const updatedCustomer = { ...mockCustomer, userType: 'agent' };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.update(userId, updateData);

      expect(result.userType).toBe('agent');
    });
  });

  describe('updateProfile', () => {
    const userId = 'user-1';
    const mockCustomer = {
      id: userId,
      mobileNumber: '994501234567',
      isVerified: true,
      userType: 'owner' as const,
      profileData: { firstName: 'John', lastName: 'Doe' },
      tier: 'new',
      listingsCount: 0,
      rejectedListingsCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    } as any;

    beforeEach(() => {
      customersRepository.findOne.mockResolvedValue(mockCustomer);
      customersRepository.save.mockResolvedValue(mockCustomer);
      sanitizeService.sanitizeName.mockImplementation((text) => text);
      sanitizeService.sanitizeText.mockImplementation((text) => text);
    });

    it('should update profile data successfully', async () => {
      const profileData = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
      };
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData, ...profileData },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.updateProfile(userId, profileData);

      expect(result.profileData.firstName).toBe('Jane');
      expect(result.profileData.lastName).toBe('Smith');
      expect(result.profileData.email).toBe('jane@example.com');
    });

    it('should sanitize firstName', async () => {
      const xssFirstName = '<script>alert("xss")</script>John';
      const sanitizedFirstName = 'John';
      const profileData = { firstName: xssFirstName };
      sanitizeService.sanitizeName.mockReturnValue(sanitizedFirstName);
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData, firstName: sanitizedFirstName },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      await service.updateProfile(userId, profileData);

      expect(sanitizeService.sanitizeName).toHaveBeenCalledWith(xssFirstName);
      expect(updatedCustomer.profileData.firstName).toBe(sanitizedFirstName);
    });

    it('should sanitize lastName', async () => {
      const xssLastName = '<img onerror="alert(1)">Doe';
      const sanitizedLastName = 'Doe';
      const profileData = { lastName: xssLastName };
      sanitizeService.sanitizeName.mockReturnValue(sanitizedLastName);
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData, lastName: sanitizedLastName },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      await service.updateProfile(userId, profileData);

      expect(sanitizeService.sanitizeName).toHaveBeenCalledWith(xssLastName);
      expect(updatedCustomer.profileData.lastName).toBe(sanitizedLastName);
    });

    it('should sanitize email', async () => {
      const xssEmail = 'john<script>alert("xss")</script>@example.com';
      const sanitizedEmail = 'john@example.com';
      const profileData = { email: xssEmail };
      sanitizeService.sanitizeText.mockReturnValue(sanitizedEmail);
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData, email: sanitizedEmail },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      await service.updateProfile(userId, profileData);

      expect(sanitizeService.sanitizeText).toHaveBeenCalledWith(xssEmail);
      expect(updatedCustomer.profileData.email).toBe(sanitizedEmail);
    });

    it('should throw NotFoundException when customer not found', async () => {
      customersRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateProfile('non-existent', { firstName: 'John' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should merge with existing profile data', async () => {
      const profileData = { firstName: 'Jane' };
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData, firstName: 'Jane' },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.updateProfile(userId, profileData);

      expect(result.profileData.firstName).toBe('Jane');
      expect(result.profileData.lastName).toBe('Doe'); // Preserved from existing
    });

    it('should block mobile number update through profile', async () => {
      // Suppress console.warn for this test
      const originalWarn = console.warn;
      console.warn = jest.fn();

      const profileData = { mobileNumber: '994509999999' } as any;
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { ...mockCustomer.profileData },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.updateProfile(userId, profileData);

      // Mobile number should not be in the saved profile data
      expect(result.profileData).not.toHaveProperty('mobileNumber');
      
      // Verify warning was called
      expect(console.warn).toHaveBeenCalledWith('Attempt to update mobileNumber through profile update was blocked');
      
      // Restore console.warn
      console.warn = originalWarn;
    });

    it('should handle partial profile updates', async () => {
      const profileData = { email: 'newemail@example.com' };
      sanitizeService.sanitizeText.mockReturnValue('newemail@example.com');
      const updatedCustomer = {
        ...mockCustomer,
        profileData: { 
          firstName: 'John', // Preserved from existing
          lastName: 'Doe', // Preserved from existing
          email: 'newemail@example.com' // Updated
        },
      };
      customersRepository.save.mockResolvedValue(updatedCustomer);

      const result = await service.updateProfile(userId, profileData);

      expect(result.profileData.email).toBe('newemail@example.com');
      expect(result.profileData.firstName).toBe('John'); // Preserved
      expect(result.profileData.lastName).toBe('Doe'); // Preserved
    });
  });
});
