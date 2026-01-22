import { ThrottlerModuleOptions } from '@nestjs/throttler';

export const throttlerConfig: ThrottlerModuleOptions = {
  throttlers: [
    {
      ttl: 60000, // 1 minute
      limit: 100, // 100 requests per minute (default)
    },
  ],
  // Note: Redis storage requires @nestjs/throttler-storage-redis
  // For now, using in-memory storage (works for single instance)
  // In production with multiple instances, configure Redis storage
};

// Rate limit configurations for specific endpoints
export const rateLimitConfigs = {
  // OTP endpoints - very strict
  otpRequest: {
    ttl: 900000, // 15 minutes
    limit: 3, // 3 requests per 15 minutes
  },
  otpVerify: {
    ttl: 900000, // 15 minutes
    limit: 10, // 10 attempts per 15 minutes
  },
  // Auth endpoints
  login: {
    ttl: 900000, // 15 minutes
    limit: 5, // 5 login attempts per 15 minutes
  },
  register: {
    ttl: 3600000, // 1 hour
    limit: 3, // 3 registrations per hour
  },
  // General API
  default: {
    ttl: 60000, // 1 minute
    limit: 100, // 100 requests per minute
  },
  // Admin endpoints
  admin: {
    ttl: 60000, // 1 minute
    limit: 50, // 50 requests per minute
  },
};
