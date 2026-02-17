# OrionOps — Architecture

## Monorepo layout
- `apps/web`: Next.js + TypeScript (frontend)
- `apps/api`: NestJS + TypeScript (backend API)
- `apps/worker`: Node/TS worker for async jobs
- `packages/db`: Prisma + shared Prisma client wrapper

## Runtime dependencies
- PostgreSQL (primary database)
- Redis (cache, rate limiting, queues, websocket adapter later)

## Tenancy model
- Tenant == Workspace.
- Every protected resource is scoped by `workspaceId`.
- Access is granted by workspace membership + role.

## Identity & Auth
- Email/password auth (argon2 hashing).
- Access token (short TTL) + refresh token rotation.
- Tokens delivered via HTTP-only cookies (web-friendly).
- Refresh tokens stored hashed in DB (revocable, expirable).

## Authorization
- RBAC based on membership role (OWNER/ADMIN/MEMBER/VIEWER).
- Server-side enforcement; never trust client-provided workspace context.

## Data access
- Prisma 7 with Postgres adapter.
- Shared DB package `@orionops/db` used by API and worker.

## Future architecture (planned)
### Events & Outbox
- Append-only audit trail and outbox table.
- Worker consumes outbox to:
  - emit websocket events
  - send webhooks
  - update search indexes / read models

### Realtime
- Socket.IO gateway in API.
- Rooms: `workspace:{id}`, `project:{id}`, `user:{id}`
- Redis adapter for horizontal scaling.

### Observability
- OpenTelemetry tracing (API + worker)
- Structured logs
- Metrics for queue, websocket, DB operations
