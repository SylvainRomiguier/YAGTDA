# Implementation Plan: YAGTDA MVP

> Spec: [docs/spec/yagtda-mvp.md](../docs/spec/yagtda-mvp.md) · Contract: [AGENTS.md](../AGENTS.md) · Intent: [docs/intent/yagtda-app.md](../docs/intent/yagtda-app.md)

## Overview

Scaffold the pnpm monorepo and deliver the MVP vertically: auth → crews/invites → projects → tickets → kanban DnD → epics/sprints/backlog → filters → Docker packaging. Every task is a test-driven slice (RED → GREEN → commit) that leaves the stack runnable.

## Architecture Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Runtime | Node 22 LTS, pnpm 9+ workspaces | Contract (§1); LTS + native TS stripping support |
| Shared package | `packages/shared` built with tsup (watch + d.ts), consumed as workspace dep | Single zod source for api validation & web typing (contract §4) |
| Backend DI | Manual composition root (`apps/api/src/config/container.ts`) | Hexagonal needs no DI framework; keeps deps explicit and testable |
| JWT | `@fastify/jwt` (access) + rotating refresh tokens (opaque, stored hashed in DB) | Spec §5; refresh rotation needs storage anyway |
| Password hashing | bcrypt (≥10 rounds) | Spec §5, simplest native option |
| ORM | Drizzle + drizzle-kit (`generate`/`migrate`), committed migrations | Contract §5 |
| DnD | Sortable.js wrapped in `useDragAndDrop` composable | Spec §4; composable isolates it for future real-time |
| State / routing | Pinia + vue-router | Contract §3 |
| API client | `fetch` + zod response validation in `apps/web/src/api` | Catches contract drift at runtime |
| Tests | Vitest everywhere; use-case unit tests with fake ports; repository integration tests against the compose Postgres (separate `yagtda_test` DB) | Spec §5; no testcontainers dependency |
| Lint/format | ESLint (flat) + Prettier, shared configs in `packages/` later if needed | Definition of done requires `pnpm -r lint` |

## Task List

### Phase 1: Foundation

- [ ] Task 1: Monorepo scaffold (pnpm workspaces, TS strict, ESLint/Prettier, Vitest, `apps/api` + `apps/web` + `packages/shared` skeletons, root scripts green)
- [ ] Task 2: Infrastructure — `docker-compose.yml` Postgres (volume, `5432:5432`, env-overridable creds), api config (zod env), Fastify factory + `/healthz`, Drizzle setup + `db:migrate`/`db:generate` scripts

### Checkpoint: Foundation

- [ ] `pnpm -r typecheck && pnpm -r lint && pnpm -r test` green
- [ ] `docker compose up` → `GET /healthz` 200 against real Postgres

### Phase 2: Auth & Crews

- [ ] Task 3: Auth backend — shared zod auth schemas; `User` domain; use cases Register/Login/Refresh/Me; bcrypt + JWT adapters; `users` table + repo; routes `/api/v1/auth/*`
- [ ] Task 4: Auth frontend — typed api client, auth Pinia store (access in memory, refresh via httpOnly cookie), login/register pages, router guards, `/auth/me` bootstrap
- [ ] Task 5: Crews backend — crew CRUD, `crew_members` with roles, membership authorization enforced in use cases (403 for non-members)
- [ ] Task 6: Invites backend — invite by email (token + expiry), accept-join flow
- [ ] Task 7: Crews UI — crew list, create crew, crew dashboard (members list, invite dialog, role management)

### Checkpoint: Auth & Crews

- [ ] Two users register, one invites the other, both see the crew
- [ ] Non-member access to crew resources returns 403 (tested)

### Phase 3: Projects & Tickets

- [ ] Task 8: Projects — backend CRUD under crew + UI (project grid on crew dashboard, create project)
- [ ] Task 9: Ticket core backend — `Ticket` domain + status state machine, shared schemas, per-project numbering, create/update/list with filters (status/assignee/epic/sprint), `position` ordering
- [ ] Task 10: Ticket create UI — create-ticket dialog (type, title, estimate…), ticket list view on project page
- [ ] Task 11: Kanban board (read) — `GET` board grouped by status, `BoardPage` with 4 columns, `TicketCard` (type icon + color, priority chip, epic chip, avatar, estimate)
- [ ] Task 12: Drag & drop — `PATCH /tickets/:id/move` (status + position), `useDragAndDrop` composable, optimistic move with revert + refetch on failure

### Checkpoint: Projects & Tickets

- [ ] Register → crew → project → ticket → drag across columns works in browser; order survives reload

### Phase 4: Planning & Polish

- [ ] Task 13: Epics — backend CRUD + UI (epic chips, color/group header on board)
- [ ] Task 14: Sprints & backlog — backend sprint CRUD + activate/close, sprint assignment, `BacklogPage` (drag in/out of sprints)
- [ ] Task 15: Ticket drawer & filters — slide-over drawer (all fields), filter bar (assignee/epic/sprint/type chips), URL-synced filters
- [ ] Task 16: Polling — `usePolling` (≈15 s, isolated), manual refresh button; empty states with primary action
- [ ] Task 17: Docker packaging — multi-stage Dockerfiles (api, web served + proxied), full `docker compose up` (db + api + web), `.env.example`

### Checkpoint: Complete

- [ ] Every acceptance criterion in spec §6 checked
- [ ] `docker compose up` serves the full app end-to-end, zero manual steps

## Dependency Graph

```text
T1 ── T2 ── T3 ── T4 ── T5 ── T6 ── T7
                          │
              T8 ── T9 ── T10 ── T11 ── T12
                                  │
                   T13, T14, T15 (parallel-ish) ── T16 ── T17
```

T13/T14/T15 only need T12; they can be reordered or parallelized. Everything else is strictly sequential.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| DnD optimistic updates race with polling refetch | Med | Polling skips while a drag/move is in flight; revert-on-error path tested (T12) |
| `position` float collisions after concurrent moves | Low | Recompute neighbors on move (midpoint between siblings); refactor to integer/lexicographic later if needed |
| Auth token handling in dev (CORS/cookies) | Med | Vite dev proxy to api in T4; cookie settings centralized in config |
| Drizzle migration drift | Med | Migrations committed; CI/DoD runs `db:migrate` on fresh DB (T2 scripts) |
| Scope leak (websockets, time tracking…) | High | AGENTS.md §0.7 + DoD checklist item; plan contains no such task |

## Open Questions

- None blocking. Node 22 + pnpm 9 assumed; flag if the company target dictates otherwise later.
