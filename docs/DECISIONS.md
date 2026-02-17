# OrionOps — Decisions (ADR-lite)

## 2026-02-17 — Monorepo with pnpm + turborepo
**Decision:** Use a pnpm workspace monorepo orchestrated by Turborepo.  
**Why:** Fast iteration, shared packages, single repo for portfolio, scalable structure.  
**Trade-offs:** Requires workspace discipline (versions, builds, exports).

## 2026-02-17 — Frontend: Next.js (App Router) + TypeScript
**Decision:** Next.js for web app.  
**Why:** Market standard, strong DX, server components option, easy deployment.

## 2026-02-17 — Backend: NestJS + TypeScript
**Decision:** NestJS for API.  
**Why:** Opinionated structure, testability, guards/interceptors, common in enterprise.

## 2026-02-17 — Database: Postgres + Prisma 7 (PG adapter)
**Decision:** Postgres as primary DB with Prisma ORM v7 using the official adapter.  
**Why:** Strong relational guarantees, migrations, typed client.

## 2026-02-17 — Redis as shared infra dependency
**Decision:** Redis for queues, rate limits, and realtime scaling later.  
**Why:** Simple, proven, broad ecosystem support.

## 2026-02-17 — Auth strategy: httpOnly cookies + refresh rotation
**Decision:** Access token short TTL + refresh token rotation stored hashed in DB; cookies for browser.  
**Why:** Secure-by-default for web, revocation, reduced XSS exposure.
