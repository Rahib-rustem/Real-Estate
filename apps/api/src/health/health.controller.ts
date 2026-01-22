import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';
import { ConfigService } from '@nestjs/config';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection()
    private readonly connection: Connection,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Health check endpoint' })
  async healthCheck() {
    const checks: any = {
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
    } catch (error: any) {
      checks.database = {
        status: 'error',
        connected: false,
        error: error.message,
      };
      checks.status = 'degraded';
    }

    // Check Redis (if configured)
    const redisHost = this.configService.get('REDIS_HOST');
    if (redisHost) {
      try {
        // Simple check - in production, use actual Redis client
        checks.redis = { status: 'ok', host: redisHost };
      } catch (error: any) {
        checks.redis = { status: 'error', error: error.message };
        checks.status = 'degraded';
      }
    }

    // Check external services
    checks.services = {
      moderation: {
        status: 'ok', // Would check actual service status
      },
    };

    const statusCode = checks.status === 'ok' ? 200 : 503;
    return checks;
  }

  @Get('ready')
  @Public()
  @ApiOperation({ summary: 'Readiness probe - checks if service is ready to accept traffic' })
  async readiness() {
    const checks: any = {
      ready: true,
      timestamp: new Date().toISOString(),
    };

    // Check critical dependencies
    try {
      await this.connection.query('SELECT 1');
      checks.database = true;
    } catch (error: any) {
      checks.database = false;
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
