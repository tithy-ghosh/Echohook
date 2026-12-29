# ADR 003: Supabase for managed PostgreSQL

## Status
Accepted (2026-12-29)

## Context
The project needs a managed PostgreSQL database for development and deployment. The developer's PC has 8 GB RAM, so local Docker is avoided.

## Decision
Use Supabase (Singapore region). Runtime connections use the transaction pooler (port 6543) with `prepare: false`. Migrations use the session pooler (port 5432), because the direct connection is IPv6-only by default.

## Consequences
- No local Postgres or Docker needed during development.
- Free projects pause after inactivity; resume from the dashboard before work.
- Two connection strings to manage (`DATABASE_URL`, `DATABASE_URL_DIRECT`).
- Neon was the alternative; switching requires only a connection string change.