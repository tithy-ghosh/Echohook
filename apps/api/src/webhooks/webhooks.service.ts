import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DRIZZLE } from '../database/database.module';
import type { Db } from '../database/types';
import { events } from '../database/schema';
import { getHeader, HeaderMap } from '../common/headers';

// Never store credentials sent by the sender.
const DROPPED_HEADERS = ['authorization', 'cookie', 'set-cookie'];

export interface IngestInput {
  sourceId: string;
  rawBody: Buffer;
  headers: HeaderMap;
}

@Injectable()
export class WebhooksService {
  constructor(@Inject(DRIZZLE) private readonly db: Db) {}

  async ingest(input: IngestInput): Promise<{ eventId: string; duplicate: boolean }> {
    const externalId = getHeader(input.headers, 'x-webhook-id');
    if (!externalId) {
      throw new BadRequestException('Missing X-Webhook-Id header');
    }

    const rawText = input.rawBody.toString('utf8');
    const payload = safeParseJson(rawText);

    // INSERT ... ON CONFLICT DO NOTHING: the database decides if this is a duplicate.
    // This is safer than "check first, then insert", because two requests can race.
    const inserted = await this.db
      .insert(events)
      .values({
        sourceId: input.sourceId,
        externalId,
        eventType: extractType(payload),
        headers: sanitizeHeaders(input.headers),
        rawBody: rawText,
        payload,
      })
      .onConflictDoNothing({ target: [events.sourceId, events.externalId] })
      .returning({ id: events.id });

    if (inserted.length > 0) {
      return { eventId: inserted[0].id, duplicate: false };
    }

    // Duplicate: return the original event id, so the sender sees a stable answer.
    const [existing] = await this.db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.sourceId, input.sourceId), eq(events.externalId, externalId)))
      .limit(1);

    return { eventId: existing.id, duplicate: true };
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