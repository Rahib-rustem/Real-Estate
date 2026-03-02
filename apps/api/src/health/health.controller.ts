import { Controller, Get, HttpCode, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Inject } from '@nestjs/common';
import { REDIS_CLIENT } from '../common/redis/redis.module';
import Redis from 'ioredis';

import { getErrorMessage } from '../common/types/errors.types';
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection()
    private readonly connection: Connection,
    private readonly configService: ConfigService,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Health check endpoint' })
  async healthCheck() {
    const checks: Record<string, unknown> = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: this.configService.get('NODE_ENV') || 'development',
      version: '1.0.0',
    };

    // Check database connection
    try {
      await this.connection.query('SELECT 1');
      checks.database = { status: 'ok', connected: true };
    } catch (error: unknown) {
      checks.database = {
        status: 'error',
        connected: false,
        error: getErrorMessage(error),
      };
      checks.status = 'degraded';
    }

    // Check Redis connection
    try {
      const redisPing = await this.redisClient.ping();
      const redisMode = this.configService.get('REDIS_SENTINELS') ? 'sentinel' : 'single';
      const redisInfo = await this.redisClient.info('server');
      const redisRole = redisInfo.includes('role:master')
        ? 'master'
        : redisInfo.includes('role:slave')
          ? 'replica'
          : 'unknown';

      checks.redis = {
        status: redisPing === 'PONG' ? 'ok' : 'error',
        mode: redisMode,
        role: redisMode === 'sentinel' ? redisRole : 'single',
        connected: redisPing === 'PONG',
      };

      if (redisPing !== 'PONG') {
        checks.status = 'degraded';
      }
    } catch (error: unknown) {
      checks.redis = {
        status: 'error',
        connected: false,
        error: getErrorMessage(error),
      };
      checks.status = 'degraded';
    }

    // Check external services
    checks.services = {
      moderation: {
        status: 'ok', // Would check actual service status
      },
    };

    // Return 503 when DB or Redis is down so load balancers and monitors see failure
    if (checks.status !== 'ok') {
      throw new HttpException(checks, HttpStatus.SERVICE_UNAVAILABLE);
    }
    return checks;
  }

  @Get('ready')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Readiness probe - checks if service is ready to accept traffic' })
  async readiness() {
    const checks: Record<string, unknown> = {
      ready: true,
      timestamp: new Date().toISOString(),
    };

    // Check critical dependencies
    try {
      await this.connection.query('SELECT 1');
      checks.database = true;
    } catch (error: unknown) {
      checks.database = false;
      checks.ready = false;
    }

    // Check Redis
    try {
      const redisPing = await this.redisClient.ping();
      checks.redis = redisPing === 'PONG';
      if (redisPing !== 'PONG') {
        checks.ready = false;
      }
    } catch (error: unknown) {
      checks.redis = false;
      checks.ready = false;
    }

    return checks;
  }

  @Get('live')
  @Public()
  @ApiOperation({ summary: 'Liveness probe - checks if service is alive' })
  async liveness() {
    return {
      alive: true,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
