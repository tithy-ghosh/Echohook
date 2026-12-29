# ADR 001: pnpm workspaces instead of Turborepo

## Status
Accepted (2026-12-29)

## Context
The project has four packages (api, worker, dashboard, shared) and is built by one developer.

## Decision
Use pnpm workspaces for monorepo management. Do not use Turborepo.

## Consequences
- Simple setup and fewer tools to learn during the project.
- No build cache across packages. Acceptable at this size.
- Turborepo can be added later if build time grows or package count exceeds about 5-6.