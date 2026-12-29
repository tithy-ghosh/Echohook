import { Global, Module } from '@nestjs/common';
import Redis from 'ioredis';
import { requireEnv } from '../config/env';

export const REDIS = Symbol('REDIS');

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      useFactory: (): Redis =>
        new Redis(requireEnv('REDIS_URL'), {
          // BullMQ needs this setting; set it now so Phase 2 works without changes
          maxRetriesPerRequest: null,
        }),
    },
  ],
  exports: [REDIS],
})
export class RedisModule {}