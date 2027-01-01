import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, or } from 'drizzle-orm';
import type { Queue } from 'bullmq';
import { EVENT_STATUS, type DeliveryJobData } from '@webhook-relay/shared';
import { DRIZZLE } from '../database/database.module';
import type { Db } from '../database/types';
import { events, routes } from '../database/schema';
import { getHeader, HeaderMap } from '../common/headers';
import { DELIVERY_QUEUE } from '../queue/queue.module';

// Never store credentials sent by the sender.
const DROPPED_HEADERS = ['authorization', 'cookie', 'set-cookie'];

export interface IngestInput {
  sourceId: string;
  rawBody: Buffer;
  headers: HeaderMap;
}

@Injectable()
export class WebhooksService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Db,
    @Inject(DELIVERY_QUEUE) private readonly queue: Queue<DeliveryJobData>,
  ) {}

  async ingest(input: IngestInput): Promise<{ eventId: string; duplicate: boolean }> {
    const externalId = getHeader(input.headers, 'x-webhook-id');
    if (!externalId) {
      throw new BadRequestException('Missing X-Webhook-Id header');
    }

    const rawText = input.rawBody.toString('utf8');
    const payload = safeParseJson(rawText);
    const eventType = extractType(payload);

    // The database decides about duplicates. Two identical requests can race, and this still holds.
    const inserted = await this.db
      .insert(events)
      .values({
        sourceId: input.sourceId,
        externalId,
        eventType,
        headers: sanitizeHeaders(input.headers),
        rawBody: rawText,
        payload,
      })
      .onConflictDoNothing({ target: [events.sourceId, events.externalId] })
      .returning({ id: events.id });

    if (inserted.length > 0) {
      const eventId = inserted[0].id;
      await this.dispatch(eventId, input.sourceId, eventType);
      return { eventId, duplicate: false };
    }

    // Duplicate: return the original id. No new job is created.
    const [existing] = await this.db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.sourceId, input.sourceId), eq(events.externalId, externalId)))
      .limit(1);

    return { eventId: existing.id, duplicate: true };
  }

  /** Find matching routes, create one job per route, then update the event status. */
  private async dispatch(eventId: string, sourceId: string, eventType: string | null) {
    // Route with no eventType matches everything. Otherwise the types must be equal.
    const typeMatch = eventType
      ? or(isNull(routes.eventType), eq(routes.eventType, eventType))
      : isNull(routes.eventType);

    const matching = await this.db
      .select({ id: routes.id })
      .from(routes)
      .where(and(eq(routes.sourceId, sourceId), eq(routes.isActive, true), typeMatch));

    if (matching.length === 0) {
      await this.setStatus(eventId, EVENT_STATUS.UNROUTED);
      return;
    }

    // jobId is fixed per (event, route). BullMQ ignores a second job with the same id.
    await this.queue.addBulk(
      matching.map((route) => ({
        name: 'deliver',
        data: { eventId, routeId: route.id },
        opts: {
          jobId: `${eventId}-${route.id}`,
          attempts: 1,          // Phase 2: one try. Phase 3 adds retry with backoff.
          removeOnComplete: { age: 86400, count: 1000 },
          removeOnFail: false,  // failed jobs stay for inspection
        },
      })),
    );

    await this.setStatus(eventId, EVENT_STATUS.QUEUED);
  }

  private async setStatus(eventId: string, status: string) {
    await this.db.update(events).set({ status }).where(eq(events.id, eventId));
  }
}

function safeParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractType(payload: unknown): string | null {
  if (payload && typeof payload === 'object' && 'type' in payload) {
    const type = (payload as { type: unknown }).type;
    return typeof type === 'string' ? type : null;
  }
  return null;
}

function sanitizeHeaders(headers: HeaderMap): Record<string, string | string[]> {
  const clean: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value !== undefined && !DROPPED_HEADERS.includes(key)) {
      clean[key] = value;
    }
  }
  return clean;
}