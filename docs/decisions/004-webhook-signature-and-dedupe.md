# ADR 004: Webhook signature scheme and deduplication

## Status
Accepted (2026-01-XX)

## Context
Incoming webhooks can be forged, replayed, or delivered twice by the sender.

## Decision
- Signature: HMAC-SHA256 over "<timestamp>.<raw body>", sent as `sha256=<hex>`.
- Timestamp header `X-Webhook-Timestamp` (unix seconds), tolerance 300 seconds.
- Event identity: `X-Webhook-Id` header, unique per (source, id) in Postgres.
- Duplicates are resolved by the database (`INSERT ... ON CONFLICT DO NOTHING`), not by application checks.
- Secrets are encrypted with AES-256-GCM. Admin routes are protected by `x-admin-key`.

## Consequences
- Replay within the 5-minute window is blocked by timestamp, and by dedupe for the same event id.
- Senders must include `X-Webhook-Id` and `X-Webhook-Timestamp`. Real providers differ, so a per-source adapter may be needed later.
- A single admin key is simple but not multi-user. Full auth comes in Phase 5 or 6.