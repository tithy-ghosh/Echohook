import type { Job } from 'bullmq';
import { computeSignature, EVENT_STATUS, type DeliveryJobData } from '@webhook-relay/shared';
import { sql } from './db';
import { decryptSecret } from './crypto';

const TIMEOUT_MS = 10_000;

interface RouteRow {
  id: string;
  target_url: string;
  target_secret_encrypted: string;
  is_active: boolean;
}

interface EventRow {
  id: string;
  source_id: string;
  external_id: string;
  event_type: string | null;
  raw_body: string;
}

/** Called by BullMQ for every job. One job = one event sent to one route. */
export async function processDelivery(job: Job<DeliveryJobData>): Promise<void> {
  const { eventId, routeId } = job.data;
  const attemptNo = job.attemptsMade + 1;

  const [route] = await sql<RouteRow[]>`
    select id, target_url, target_secret_encrypted, is_active
    from routes where id = ${routeId}`;
  if (!route || !route.is_active) {
    // Not an error: the route was removed or disabled after the job was queued.
    console.log(`[skip] route ${routeId} missing or disabled`);
    return;
  }

  const [event] = await sql<EventRow[]>`
    select id, source_id, external_id, event_type, raw_body
    from events where id = ${eventId}`;
  if (!event) {
    console.log(`[skip] event ${eventId} missing`);
    return;
  }

  await sql`update events set status = ${EVENT_STATUS.DELIVERING} where id = ${eventId}`;

  // Send the exact bytes we stored. Signing and sending the same bytes keeps the signature valid.
  const body = Buffer.from(event.raw_body, 'utf8');
  const timestamp = String(Math.floor(Date.now() / 1000));
  const secret = decryptSecret(route.target_secret_encrypted);
  const signature = computeSignature(secret, timestamp, body);

  let statusCode: number | null = null;
  let error: string | null = null;
  const started = Date.now();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(route.target_url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-relay-id': event.external_id,
        'x-relay-timestamp': timestamp,
        'x-relay-signature': signature,
        'idempotency-key': `${event.source_id}:${event.external_id}`,
      },
      body,
      signal: controller.signal,
    });
    statusCode = res.status;
    await res.arrayBuffer(); // read and discard so the connection is released
  } catch (err) {
    error =
      err instanceof Error && err.name === 'AbortError'
        ? `timeout after ${TIMEOUT_MS}ms`
        : String(err);
  } finally {
    clearTimeout(timer);
  }

  const responseMs = Date.now() - started;

  // Record the attempt first, so the history exists even if the job fails below.
  await sql`
    insert into delivery_attempts (event_id, route_id, attempt_no, status_code, response_ms, error)
    values (${eventId}, ${routeId}, ${attemptNo}, ${statusCode}, ${responseMs}, ${error})`;

  const ok = statusCode !== null && statusCode >= 200 && statusCode < 300;
  if (!ok) {
    // Throwing marks the BullMQ job as failed. Phase 3 turns this into a retry.
    throw new Error(`Delivery failed (attempt ${attemptNo}): ${error ?? `HTTP ${statusCode}`}`);
  }

  await markDeliveredIfComplete(event);
  console.log(`[delivered] event ${eventId} -> route ${routeId} in ${responseMs}ms`);
}

/** The event is "delivered" only when every matching route has a 2xx attempt. */
async function markDeliveredIfComplete(event: EventRow): Promise<void> {
  const [{ total }] = await sql<{ total: number }[]>`
    select count(*)::int as total from routes
    where source_id = ${event.source_id}
      and is_active = true
      and (event_type is null or event_type = ${event.event_type})`;

  const [{ delivered }] = await sql<{ delivered: number }[]>`
    select count(distinct route_id)::int as delivered from delivery_attempts
    where event_id = ${event.id}
      and status_code between 200 and 299`;

  if (delivered >= total) {
    await sql`update events set status = ${EVENT_STATUS.DELIVERED} where id = ${event.id}`;
  }
}