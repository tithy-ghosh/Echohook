import { Global, Module } from '@nestjs/common';
import { Queue } from 'bullmq';
import type Redis from 'ioredis';
import { DELIVERY_QUEUE_NAME, type DeliveryJobData } from '@webhook-relay/shared';
import { REDIS } from '../redis/redis.module';

export const DELIVERY_QUEUE = Symbol('DELIVERY_QUEUE');

// Global so any module can inject the producer without importing this module.
@Global()
@Module({
  providers: [
    {
      provide: DELIVERY_QUEUE,
      inject: [REDIS],
      useFactory: (redis: Redis): Queue<DeliveryJobData> =>
        new Queue<DeliveryJobData>(DELIVERY_QUEUE_NAME, { connection: redis }),
    },
  ],
  exports: [DELIVERY_QUEUE],
})
export class QueueModule {}