import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { RedisService } from '../../infrastructure/redis/redis.service.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check API, PostgreSQL, and Redis health' })
  async check() {
    let dbStatus: 'up' | 'down' = 'down';
    try {
      await this.dataSource.query('SELECT 1');
      dbStatus = 'up';
    } catch {
      dbStatus = 'down';
    }

    const redisStatus = await this.redis.ping();

    return {
      status: dbStatus === 'up' ? 'ok' : 'degraded',
      database: dbStatus,
      redis: redisStatus,
      uptimeSec: Math.round(process.uptime()),
    };
  }
}
