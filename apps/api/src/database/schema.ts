import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// A source is an external service that sends us webhooks (e.g. a payment gateway).
export const sources = pgTable('sources', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  signatureHeader: text('signature_header').notNull().default('x-webhook-signature'),
  secretEncrypted: text('secret_encrypted').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// A route says: "for this source, deliver events of this type to this target URL".
export const routes = pgTable(
  'routes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    eventType: text('event_type'), // null means "all event types"
    targetUrl: text('target_url').notNull(),
    targetSecretEncrypted: text('target_secret_encrypted').notNull(),
    maxAttempts: integer('max_attempts').notNull().default(5),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('routes_source_id_idx').on(table.sourceId)],
);

// One row per incoming webhook. The unique index is the dedupe guarantee.
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    externalId: text('external_id').notNull(), // value of the X-Webhook-Id header
    eventType: text('event_type'),
    headers: jsonb('headers').notNull(),
    rawBody: text('raw_body').notNull(),
    payload: jsonb('payload'), // parsed JSON, null if body is not JSON
    status: text('status').notNull().default('received'),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('events_source_external_uq').on(table.sourceId, table.externalId),
  ],
);

// One row per delivery attempt (used in Phase 2 and 3).
export const deliveryAttempts = pgTable(
  'delivery_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    routeId: uuid('route_id')
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    attemptNo: integer('attempt_no').notNull(),
    statusCode: integer('status_code'),
    responseMs: integer('response_ms'),
    error: text('error'),
    attemptedAt: timestamp('attempted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('attempts_event_id_idx').on(table.eventId)],
);

export const schema = { sources, routes, events, deliveryAttempts };