# YAGTDA MVP — Task List

> Plan & rationale: [tasks/plan.md](plan.md) · Spec: [docs/spec/yagtda-mvp.md](../docs/spec/yagtda-mvp.md)
> Consumed by `/build` (one task per invocation) — check a task only when its acceptance criteria, tests, and commit are done.

## Phase 1: Foundation

- [x] **Task 1: Monorepo scaffold** — pnpm workspaces, TS strict, ESLint/Prettier, Vitest, skeletons for `apps/api`, `apps/web`, `packages/shared`; `pnpm -r typecheck|lint|test` green. _(M, deps: —)_
- [x] **Task 2: Infrastructure** — `docker-compose.yml` (Postgres latest, named volume, `5432:5432`, env-overridable creds), api zod env config, Fastify factory + `/healthz`, Drizzle + `db:migrate`/`db:generate`. Verify: compose up → `/healthz` 200. _(M, deps: 1)_

### Checkpoint: Foundation

- [x] All checks green + healthz against real Postgres

## Phase 2: Auth & Crews

- [x] **Task 3: Auth backend** — shared zod auth schemas, `User` domain, Register/Login/Refresh/Me use cases, bcrypt + `@fastify/jwt` adapters, `users` table + repo, `/api/v1/auth/*` routes, tests. _(M, deps: 2)_
- [x] **Task 4: Auth frontend** — typed api client (zod-validated), auth store (access in memory, refresh httpOnly cookie), login/register pages, router guards, `/auth/me` bootstrap. _(M, deps: 3)_
- [x] **Task 5: Crews backend** — crew CRUD, `crew_members` roles, membership authorization in use cases (403), tests. _(M, deps: 4)_
- [x] **Task 6: Invites backend** — invite by email (token + expiry), accept-join, tests. _(S, deps: 5)_
- [x] **Task 7: Crews UI** — crew list, create, dashboard (members, invite dialog, roles). _(M, deps: 5, 6)_

### Checkpoint: Auth & Crews

- [x] Two users collaborate in one crew via invite; non-member gets 403

## Phase 3: Projects & Tickets

- [x] **Task 8: Projects** — backend CRUD under crew + project grid/create UI. _(M, deps: 7)_
- [x] **Task 9: Ticket core backend** — `Ticket` domain + state machine, shared schemas, per-project numbering, create/update/list + filters, `position` ordering, tests. _(M, deps: 8)_
- [x] **Task 10: Ticket create UI** — create dialog, ticket list view. _(M, deps: 9)_
- [x] **Task 11: Kanban board (read)** — board query, `BoardPage` 4 columns, `TicketCard` (icon/color coding). _(M, deps: 10)_
- [x] **Task 12: Drag & drop** — `PATCH /tickets/:id/move`, `useDragAndDrop`, optimistic + revert/refetch, tests. _(M, deps: 11)_

### Checkpoint: Projects & Tickets

- [x] End-to-end: crew → project → ticket → drag across columns, persists after reload (API-verified; drag UI unit-tested — browser click-through pending)

## Phase 4: Planning & Polish

- [x] **Task 13: Epics** — backend CRUD + chips/grouping UI. _(M, deps: 12)_
- [x] **Task 14: Sprints & backlog** — sprint CRUD/activate/close, assignment, `BacklogPage` with DnD in/out. _(M, deps: 12)_
- [x] **Task 15: Ticket drawer & filters** — slide-over drawer (all fields), filter chips, URL sync. _(M, deps: 12)_
- [x] **Task 16: Polling** — `usePolling` (~15 s, isolated), refresh button, empty states. _(S, deps: 13, 14, 15)_
- [x] **Task 17: Docker packaging** — multi-stage Dockerfiles (api, web), full compose stack, `.env.example`. _(M, deps: 16)_

### Checkpoint: Complete

- [x] All spec §6 acceptance criteria checked; `docker compose up` zero manual steps
