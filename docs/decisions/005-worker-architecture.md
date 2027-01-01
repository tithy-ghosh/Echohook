# ADR 005: Worker as plain Node process; outbox gap accepted for now

## Status
Accepted (2027-01-01)

## Context
Delivery must run independently from the HTTP API, and survive restarts.

## Decision
- Worker is a plain Node process using BullMQ, not a Nest app. It only consumes queues.
- Worker uses raw SQL (postgres.js) and does not import the api's Drizzle schema. Sharing the schema
  would couple the two apps. Move it to a shared `packages/db` package later.
- Outgoing requests are signed with the same HMAC scheme as incoming ones (shared `computeSignature`).
- Job id is `eventId-routeId`, so one event never creates two jobs for the same route.

## Consequences
- Known gap: the event is saved, then the job is added. If Redis is down at that moment, the event stays
  at `received` with no job. A later "outbox sweeper" (Phase 3 or 4) will find and enqueue these events.
- Sender retries are safe: the duplicate check returns the original event and creates no second job.
- Two places contain crypto helpers (api and worker). Acceptable now, to be moved to shared later.