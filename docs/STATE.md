# OrionOps — STATE (handoff)

## Stack
- API: NestJS (apps/api)
- DB: Postgres (Docker) + Prisma (packages/db)
- Auth: JWT (access + refresh cookies)
- RBAC: Workspace roles (OWNER/ADMIN/MEMBER/VIEWER)
- Audit Log: /workspaces/:workspaceId/audit

## Running
- Docker Postgres: port 5434
- API: http://localhost:3001
- Web: http://localhost:3000
- Commands:
    - API dev: `pnpm -C apps/api start:dev`
    - Build API: `pnpm -C apps/api run build`

## Env
- DATABASE_URL=postgresql://...@localhost:5434/orionops?schema=public
- JWT_ACCESS_SECRET=6ec8fb2d92583ce486b10191577991c77028db5d27403925d6b7bd4caf5e2f6e69ed9f038939d5746d174fe66e2d8df33df0eb524fc455e8de6bea1c6784255a
- JWT_REFRESH_SECRET=3494c0ef7eb8e5d5c5287bb6360471eaa1d5e09380d32f201243eea4ecc6ce6bbad294bd1e18f2ced46c5f6cc14a8b80066a4ace940e70e65a8fecd54ac998c1
- INVITES_RETURN_TOKEN=true (dev only)

## What works
- Auth routes: /auth/register, /auth/login, /auth/me, /auth/refresh, /auth/logout
- Workspaces: /workspaces (list)
- Members + Invites: /workspaces/:workspaceId/invites + /invites/accept
- Audit endpoint works and now records INVITE_CREATED etc.

## Recent changes
- MembersService now calls AuditService.record() for:
    - INVITE_CREATED/UPDATED
    - INVITE_RESENT
    - INVITE_REVOKED
    - INVITE_ACCEPTED
    - MEMBER_JOINED
    - MEMBER_ROLE_CHANGED
    - MEMBER_REMOVED
- Build fixed: dist/main.js is generated (tsconfig.build.json + nest-cli.json)

## Known issues / TODO
- Audit events currently have ip/userAgent/requestId = null (need request context wiring)
- Next sprint: add ip/userAgent/requestId into audit metadata and/or columns
- Next sprint after that: WebSockets emitting the same audit events to workspace rooms

## Next tasks (Sprint N)
1) Wire request context to audit (ip, userAgent, requestId)
2) Emit realtime events (WebSocket) mirroring audit actions
3) Add cursor pagination for /audit (if not done yet)

## Useful curl
- Login:
  curl -i -c a.txt -X POST http://localhost:3001/auth/login -H "Content-Type: application/json" -d '{"email":"owner@local.dev","password":"12345678"}'
- Audit:
  curl -s -b a.txt "http://localhost:3001/workspaces/<workspaceId>/audit?limit=20"
