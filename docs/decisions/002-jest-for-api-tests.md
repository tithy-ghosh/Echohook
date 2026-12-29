# ADR 002: Jest for api tests (not Vitest)

## Status
Accepted (2026-12-29)

## Context
NestJS CLI and its test utilities are configured for Jest by default. Vitest needs extra setup for NestJS decorators.

## Decision
Use Jest for apps/api. Vitest may still be used for the React dashboard (Phase 5).

## Consequences
- No extra build configuration for NestJS.
- Less setup time, more time for core learning.