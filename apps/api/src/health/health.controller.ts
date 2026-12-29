import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import type { Sql } from 'postgres';
import Redis from 'ioredis';
import { SERVICE_NAME } from '@webhook-relay/shared';
import { PG_CLIENT } from '../database/database.module';
import { REDIS } from '../redis/redis.module';

@Controller('health')
export class HealthController {
  constructor(
    @Inject(PG_CLIENT) private readonly pg: Sql,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  @Get()
  async check() {
    const [db, cache] = await Promise.all([this.checkDb(), this.checkRedis()]);

    const body = {
      service: SERVICE_NAME,
      status: db && cache ? 'ok' : 'degraded',
      checks: {
        db: db ? 'up' : 'down',
        redis: cache ? 'up' : 'down',
      },
      timestamp: new Date().toISOString(),
    };

    // 503 when any dependency is down (monitors and load balancers rely on this)
    if (!db || !cache) {
      throw new ServiceUnavailableException(body);
    }
    return body;
  }

  private async checkDb(): Promise<boolean> {
    try {
      await this.pg`select 1`;
      return true;
    } catch {
      return false;
    }
  }

  private async checkRedis(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch {
      return false;
    }
  }
}