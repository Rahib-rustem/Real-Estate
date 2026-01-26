import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import { OtpService } from './otp.service';
import { RedisService } from '../common/redis/redis.service';

describe('OtpService', () => {
  let service: OtpService;
  let redisService: jest.Mocked<RedisService>;
  let configService: jest.Mocked<ConfigService>;

  const mockRedisService = {
    getJson: jest.fn(),
    setJson: jest.fn(),
    del: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    exists: jest.fn(),
    incr: jest.fn(),
    expire: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: RedisService, useValue: mockRedisService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<OtpService>(OtpService);
    redisService = module.get(RedisService);
    configService = module.get(ConfigService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('generateOtp', () => {
    const mobileNumber = '+994501234567';
    const normalizedMobile = '994501234567';

    it('should generate a 6-digit OTP code', async () => {
      redisService.getJson.mockResolvedValue(null);
      redisService.setJson.mockResolvedValue(undefined);

      const code = await service.generateOtp(mobileNumber);

      expect(code).toMatch(/^\d{6}$/);
      expect(parseInt(code)).toBeGreaterThanOrEqual(100000);
      expect(parseInt(code)).toBeLessThan(1000000);
    });

    it('should store OTP in Redis with correct key', async () => {
      redisService.getJson.mockResolvedValue(null);
      redisService.setJson.mockResolvedValue(undefined);

      await service.generateOtp(mobileNumber);

      expect(redisService.setJson).toHaveBeenCalledWith(
        `otp:${normalizedMobile}`,
        expect.objectContaining({
          code: expect.any(String),
          expiresAt: expect.any(Number),
        }),
        120, // 2 minutes
      );
    });

    it('should throw BadRequestException if OTP was already sent', async () => {
      // Simulate existing non-expired OTP
      redisService.getJson.mockResolvedValue({
        code: '123456',
        expiresAt: Date.now() + 60000, // 1 minute from now
      });

      await expect(service.generateOtp(mobileNumber)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should allow new OTP if previous has expired', async () => {
      // Simulate expired OTP
      redisService.getJson.mockResolvedValue({
        code: '123456',
        expiresAt: Date.now() - 1000, // 1 second ago
      });
      redisService.setJson.mockResolvedValue(undefined);

      const code = await service.generateOtp(mobileNumber);

      expect(code).toMatch(/^\d{6}$/);
    });

    it('should normalize mobile number (remove non-digits)', async () => {
      redisService.getJson.mockResolvedValue(null);
      redisService.setJson.mockResolvedValue(undefined);

      await service.generateOtp('+994 (50) 123-45-67');

      expect(redisService.setJson).toHaveBeenCalledWith(
        'otp:994501234567',
        expect.any(Object),
        expect.any(Number),
      );
    });
  });

  describe('checkOtpExists', () => {
    const mobileNumber = '+994501234567';

    it('should return true if OTP exists and not expired', async () => {
      redisService.getJson.mockResolvedValue({
        code: '123456',
        expiresAt: Date.now() + 60000,
      });

      const exists = await service.checkOtpExists(mobileNumber);

      expect(exists).toBe(true);
    });

    it('should return false if OTP does not exist', async () => {
      redisService.getJson.mockResolvedValue(null);

      const exists = await service.checkOtpExists(mobileNumber);

      expect(exists).toBe(false);
    });

    it('should return false and delete if OTP is expired', async () => {
      redisService.getJson.mockResolvedValue({
        code: '123456',
        expiresAt: Date.now() - 1000,
      });
      redisService.del.mockResolvedValue(undefined);

      const exists = await service.checkOtpExists(mobileNumber);

      expect(exists).toBe(false);
      expect(redisService.del).toHaveBeenCalled();
    });
  });

  describe('verifyOtp', () => {
    const mobileNumber = '+994501234567';
    const validCode = '123456';

    it('should return true for valid OTP', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() + 60000,
      });
      redisService.del.mockResolvedValue(undefined);

      const result = await service.verifyOtp(mobileNumber, validCode);

      expect(result).toBe(true);
      expect(redisService.del).toHaveBeenCalled(); // OTP should be removed after verification
    });

    it('should return false for invalid OTP code', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() + 60000,
      });

      const result = await service.verifyOtp(mobileNumber, '000000');

      expect(result).toBe(false);
      expect(redisService.del).not.toHaveBeenCalled();
    });

    it('should return false if OTP does not exist', async () => {
      redisService.getJson.mockResolvedValue(null);

      const result = await service.verifyOtp(mobileNumber, validCode);

      expect(result).toBe(false);
    });

    it('should return false and delete if OTP is expired', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() - 1000,
      });
      redisService.del.mockResolvedValue(undefined);

      const result = await service.verifyOtp(mobileNumber, validCode);

      expect(result).toBe(false);
      expect(redisService.del).toHaveBeenCalled();
    });
  });

  describe('generatePasswordResetCode', () => {
    const mobileNumber = '+994501234567';
    const normalizedMobile = '994501234567';

    it('should generate a 6-digit reset code', async () => {
      redisService.getJson.mockResolvedValue(null);
      redisService.setJson.mockResolvedValue(undefined);

      const code = await service.generatePasswordResetCode(mobileNumber);

      expect(code).toMatch(/^\d{6}$/);
    });

    it('should store reset code in Redis with correct prefix', async () => {
      redisService.getJson.mockResolvedValue(null);
      redisService.setJson.mockResolvedValue(undefined);

      await service.generatePasswordResetCode(mobileNumber);

      expect(redisService.setJson).toHaveBeenCalledWith(
        `reset:${normalizedMobile}`,
        expect.objectContaining({
          code: expect.any(String),
          expiresAt: expect.any(Number),
        }),
        60, // 1 minute
      );
    });

    it('should throw BadRequestException if reset code was already sent', async () => {
      redisService.getJson.mockResolvedValue({
        code: '123456',
        expiresAt: Date.now() + 30000,
      });

      await expect(service.generatePasswordResetCode(mobileNumber)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('verifyPasswordResetCode', () => {
    const mobileNumber = '+994501234567';
    const validCode = '123456';

    it('should return true for valid reset code', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() + 30000,
      });

      const result = await service.verifyPasswordResetCode(mobileNumber, validCode);

      expect(result).toBe(true);
      // Reset code should NOT be deleted on verification (wait for password reset)
      expect(redisService.del).not.toHaveBeenCalled();
    });

    it('should return false for invalid reset code', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() + 30000,
      });

      const result = await service.verifyPasswordResetCode(mobileNumber, '000000');

      expect(result).toBe(false);
    });

    it('should return false if reset code does not exist', async () => {
      redisService.getJson.mockResolvedValue(null);

      const result = await service.verifyPasswordResetCode(mobileNumber, validCode);

      expect(result).toBe(false);
    });

    it('should return false and delete if reset code is expired', async () => {
      redisService.getJson.mockResolvedValue({
        code: validCode,
        expiresAt: Date.now() - 1000,
      });
      redisService.del.mockResolvedValue(undefined);

      const result = await service.verifyPasswordResetCode(mobileNumber, validCode);

      expect(result).toBe(false);
      expect(redisService.del).toHaveBeenCalled();
    });
  });

  describe('invalidatePasswordResetCode', () => {
    const mobileNumber = '+994501234567';
    const normalizedMobile = '994501234567';

    it('should delete reset code from Redis', async () => {
      redisService.del.mockResolvedValue(undefined);

      await service.invalidatePasswordResetCode(mobileNumber);

      expect(redisService.del).toHaveBeenCalledWith(`reset:${normalizedMobile}`);
    });
  });

  describe('cleanExpiredOtps', () => {
    it('should not throw error (no-op with Redis TTL)', () => {
      expect(() => service.cleanExpiredOtps()).not.toThrow();
    });
  });
});
