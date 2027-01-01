import 'dotenv/config'; // must stay first: loads .env before other modules read process.env
import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { DELIVERY_QUEUE_NAME, type DeliveryJobData } from '@webhook-relay/shared';
import { requireEnv } from './config';
import { sql } from './db';
import { processDelivery } from './processor';

// BullMQ workers need maxRetriesPerRequest: null, or they stop on the first Redis hiccup.
const connection = new Redis(requireEnv('REDIS_URL'), { maxRetriesPerRequest: null });

const worker = new Worker<DeliveryJobData>(DELIVERY_QUEUE_NAME, processDelivery, {
  connection,
  concurrency: 5, // up to 5 deliveries at a time in this process
});

worker.on('failed', (job, err) => {
  console.error(`[failed] job ${job?.id}: ${err.message}`);
});

console.log(`Worker listening on queue "${DELIVERY_QUEUE_NAME}"`);

// Graceful shutdown: finish running jobs, then close connections.
async function shutdown(signal: string) {
  console.log(`${signal} received, shutting down...`);
  await worker.close();
  await connection.quit();
  await sql.end();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));