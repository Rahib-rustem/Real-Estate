import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { CustomersService } from '../users/users.service';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { Admin, Role } from '@apartments/database';

describe('AuthService', () => {
  let service: AuthService;
  let otpService: jest.Mocked<OtpService>;
  let customersService: jest.Mocked<CustomersService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  const mockOtpService = {
    generateOtp: jest.fn(),
    verifyOtp: jest.fn(),
    checkOtpExists: jest.fn(),
    generatePasswordResetCode: jest.fn(),
    verifyPasswordResetCode: jest.fn(),
  };

  const mockCustomersService = {
    findByMobileNumber: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    findOne: jest.fn(),
  };

  const mockAdminUsersService = {
    findByUsername: jest.fn(),
    findByEmail: jest.fn(),
    findByMobileNumber: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'NODE_ENV') return 'development';
      if (key === 'SMS_ENABLED') return 'false';
      if (key === 'JWT_SECRET') return 'test-secret';
      if (key === 'JWT_EXPIRY') return '15m';
      if (key === 'REFRESH_TOKEN_EXPIRY') return '7d';
      return undefined;
    }),
  };

  const mockAdminsRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockRolesRepository = {
    findOne: jest.fn(),
  };

  const mockAdminNotificationService = {
    createNotification: jest.fn(),
    notifyNewUser: jest.fn(),
  };

  const mockNotificationGateway = {
    broadcastToAdmins: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: OtpService, useValue: mockOtpService },
        { provide: CustomersService, useValue: mockCustomersService },
        { provide: AdminUsersService, useValue: mockAdminUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: getRepositoryToken(Admin), useValue: mockAdminsRepository },
        { provide: getRepositoryToken(Role), useValue: mockRolesRepository },
        { provide: AdminNotificationService, useValue: mockAdminNotificationService },
        { provide: NotificationGateway, useValue: mockNotificationGateway },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    otpService = module.get(OtpService);
    customersService = module.get(CustomersService);
    jwtService = module.get(JwtService);
    configService = module.get(ConfigService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('requestOtp', () => {
    const dto = { mobileNumber: '+994501234567' };

    it('should request OTP successfully', async () => {
      mockOtpService.generateOtp.mockResolvedValue('123456');

      const result = await service.requestOtp(dto);

      expect(result.message).toBe('OTP sent successfully');
      expect(mockOtpService.generateOtp).toHaveBeenCalledWith('994501234567');
    });

    it('should return OTP in development mode', async () => {
      mockOtpService.generateOtp.mockResolvedValue('123456');

      const result = await service.requestOtp(dto);

      expect(result.otp).toBe('123456');
    });

    it('should throw BadRequestException for invalid mobile number', async () => {
      await expect(service.requestOtp({ mobileNumber: '123' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should sanitize mobile number', async () => {
      mockOtpService.generateOtp.mockResolvedValue('123456');

      await service.requestOtp({ mobileNumber: '+994 50 123-45-67' });

      expect(mockOtpService.generateOtp).toHaveBeenCalledWith('994501234567');
    });
  });

  describe('verifyOtp', () => {
    const dto = {
      mobileNumber: '+994501234567',
      code: '123456',
    };

    const mockCustomer = {
      id: 'customer-1',
      mobileNumber: '994501234567',
      isVerified: true,
      profileData: null,
      userType: 'owner' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    beforeEach(() => {
      mockOtpService.checkOtpExists.mockResolvedValue(true);
      mockOtpService.verifyOtp.mockResolvedValue(true);
      mockCustomersService.findByMobileNumber.mockResolvedValue(mockCustomer);
      mockJwtService.signAsync.mockResolvedValue('mock-token');
      mockJwtService.sign.mockReturnValue('mock-refresh-token');
      mockAdminNotificationService.notifyNewUser.mockResolvedValue({ id: 'notif-1' });
    });

    it('should verify OTP and return tokens', async () => {
      const result = await service.verifyOtp(dto);

      expect(result.accessToken).toBeDefined();
      expect(result.user).toBeDefined();
      expect(mockOtpService.verifyOtp).toHaveBeenCalledWith('994501234567', '123456');
    });

    it('should create new customer if not exists', async () => {
      mockCustomersService.findByMobileNumber.mockResolvedValue(null);
      mockCustomersService.create.mockResolvedValue(mockCustomer);

      const result = await service.verifyOtp(dto);

      expect(result.user).toBeDefined();
      expect(mockCustomersService.create).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for invalid OTP', async () => {
      mockOtpService.verifyOtp.mockResolvedValue(false);
      mockOtpService.checkOtpExists.mockResolvedValue(true);

      await expect(service.verifyOtp(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for expired OTP', async () => {
      mockOtpService.verifyOtp.mockResolvedValue(false);
      mockOtpService.checkOtpExists.mockResolvedValue(false);

      await expect(service.verifyOtp(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should pass userType when verifying', async () => {
      const dtoWithUserType = { ...dto, userType: 'agent' as const };
      mockCustomersService.findByMobileNumber.mockResolvedValue(null);
      mockCustomersService.create.mockResolvedValue({
        ...mockCustomer,
        userType: 'agent',
      });

      await service.verifyOtp(dtoWithUserType);

      expect(mockCustomersService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userType: 'agent',
        }),
      );
    });
  });

  describe('refreshToken', () => {
    const mockPayload = {
      sub: 'user-1',
      type: 'customer',
    };

    beforeEach(() => {
      mockJwtService.verify.mockReturnValue(mockPayload);
      mockJwtService.verifyAsync.mockResolvedValue(mockPayload);
      mockJwtService.signAsync.mockResolvedValue('new-access-token');
      mockJwtService.sign.mockReturnValue('new-refresh-token');
      mockCustomersService.findOne.mockResolvedValue({ 
        id: 'user-1',
        mobileNumber: '994501234567',
        isVerified: true,
        profileData: null,
        userType: 'owner' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    it('should return new access token', async () => {
      const result = await service.refreshToken('valid-refresh-token');

      expect(result.accessToken).toBe('new-access-token');
      expect(mockJwtService.verify).toHaveBeenCalledWith(
        'valid-refresh-token',
        expect.any(Object),
      );
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(service.refreshToken('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockCustomersService.findOne.mockResolvedValue(null);

      await expect(service.refreshToken('valid-refresh-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('validateUser', () => {
    it('should return customer for valid customer ID', async () => {
      const mockCustomer = { id: 'customer-1', mobileNumber: '994501234567' };
      mockAdminUsersService.findOne.mockResolvedValue(null);
      mockCustomersService.findOne.mockResolvedValue(mockCustomer);

      const result = await service.validateUser('customer-1');

      expect(result).toEqual(mockCustomer);
    });

    it('should return admin user if found', async () => {
      const mockAdmin = {
        id: 'admin-1',
        mobileNumber: '994501234567',
        profileData: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockAdminUsersService.findOne.mockResolvedValue(mockAdmin);

      const result = await service.validateUser('admin-1');

      expect(result.id).toBe('admin-1');
      expect(mockCustomersService.findOne).not.toHaveBeenCalled();
    });

    it('should return null if user not found', async () => {
      mockAdminUsersService.findOne.mockResolvedValue(null);
      mockCustomersService.findOne.mockResolvedValue(null);

      const result = await service.validateUser('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('forgotPassword', () => {
    const mobileNumber = '+994501234567';

    beforeEach(() => {
      mockAdminUsersService.findByMobileNumber.mockResolvedValue({
        id: 'admin-1',
        mobileNumber: '994501234567',
      });
      mockOtpService.generatePasswordResetCode.mockResolvedValue('654321');
    });

    it('should generate reset code for existing admin', async () => {
      const result = await service.forgotPassword(mobileNumber);

      expect(result.message).toBeDefined();
    });

    it('should return generic message for non-existent admin (security)', async () => {
      mockAdminUsersService.findByMobileNumber.mockResolvedValue(null);

      const result = await service.forgotPassword(mobileNumber);

      // Should not reveal whether admin exists or not
      expect(result.message).toBeDefined();
    });
  });
});
