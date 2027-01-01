# AGENTS.md — YAGTDA technical contract

> **Read this file before writing or modifying any code.** These premises are non-negotiable.
> Intent & scope: [docs/intent/yagtda-app.md](docs/intent/yagtda-app.md) · MVP spec: [docs/spec/yagtda-mvp.md](docs/spec/yagtda-mvp.md)

YAGTDA (Yet Another Get Things Done App) is a simple, highly visual Jira-lite project-management app: multi-user, crews collaborate on projects, tickets (task/bug/story) move on a drag-and-drop kanban, grouped by epics, planned in sprints or backlog. UX reference: **Linear's workflow + Trello's board UX** — icon-driven, usable with zero manual.

## 0. Non-negotiables

1. **TypeScript strict** on both ends. No `any`, no `@ts-ignore` without a written justification in the PR/commit.
2. **pnpm workspaces** monorepo. No nested lockfiles, no npm/yarn.
3. Backend follows **hexagonal architecture** (see §2). Domain layer has **zero** imports of Fastify, Drizzle, or any I/O library.
4. Frontend follows **atomic design** (see §3) and Vue 3 **Composition API** only — no Options API, no Vuex (Pinia only).
5. **Zod** validates every external input at the API boundary. Drizzle schemas live only in the infrastructure layer.
6. Never add a dependency without checking it is maintained and Vue 3 / Fastify compatible.
7. Out-of-scope items (websockets, time tracking, mobile…) must **never** leak into v1 code — see backlog in the intent doc.

## 1. Repository layout

```text
YAGTDA/
├── AGENTS.md                  ← this contract
├── docs/
│   ├── intent/yagtda-app.md   ← confirmed statement of intent
│   └── spec/yagtda-mvp.md     ← MVP spec (domain, API, UX, acceptance criteria)
├── apps/
│   ├── api/                   ← Fastify backend (hexagonal)
│   └── web/                   ← Vue 3 frontend (atomic design + Vuetify)
├── packages/
│   └── shared/                ← zod schemas + TS types shared by api & web
├── docker/                    ← Dockerfiles
├── docker-compose.yml
└── pnpm-workspace.yaml
```

## 2. Backend — hexagonal architecture (apps/api)

```text
src/
├── domain/          # entities, value objects, domain errors, business rules. NO I/O imports.
├── application/     # use cases (one class per use case), ports (interfaces): repositories,
│                    # password hasher, token service. Depends on domain only.
├── infrastructure/  # adapters: Drizzle repositories, Postgres, Fastify routes/controllers,
│                    # Zod DTOs, JWT, bcrypt. Implements application ports.
└── config/          # env parsing (Zod), plugin registration
```

Rules:

- **Dependency direction:** infrastructure → application → domain. Never the reverse.
- One **use case per class** (`CreateTicket`, `MoveTicket`, …), injected with its port interfaces. No fat services.
- **Repositories** are interfaces in `application/`, implemented with Drizzle in `infrastructure/`.
- Controllers/route handlers are thin: parse Zod DTO → call use case → serialize response. No business logic in routes.
- SOLID is enforced practically: interface-based ports (DIP), small single-responsibility use cases (SRP), no fragile base classes, open for extension via new adapters, LSP on all port implementations.
- Auth: JWT access token (short-lived) + refresh token; passwords hashed with bcrypt/argon2. AuthN/AuthZ middleware, crew-membership checks in use cases (not in routes).
- Errors: domain errors mapped to HTTP status in one place (error mapper), never leaking internals.

## 3. Frontend — atomic design (apps/web)

```text
src/
├── assets/
├── components/
│   ├── atoms/         # Button, Badge, Avatar, Icon wrapper, TicketTypeIcon…
│   ├── molecules/     # TicketCard, SprintChip, UserChip, SearchField…
│   ├── organisms/     # KanbanBoard, KanbanColumn, TicketDrawer, CrewSidebar…
│   ├── templates/     # BoardLayout, AppShell…
│   └── pages/         # BoardPage, BacklogPage, LoginPage…
├── composables/       # useTickets, useDragAndDrop, usePolling…
├── stores/            # Pinia: auth, crew, project, board
├── router/
└── api/               # typed fetch client consuming packages/shared zod schemas
```

Rules:

- **Vuetify** provides Material Design primitives; atomic components wrap/extend them, they never fight the theme.
- `<script setup lang="ts">` only. Logic in composables; state in Pinia stores; no business logic in templates.
- Drag & drop: Sortable.js (via a `useDragAndDrop` composable or vuedraggable-next) — optimistic update, revert on failure.
- Icons: Material Design Icons (Vuetify). Every ticket type, status, and priority is **color + icon coded**, never text-only.
- Data freshness: polling/refresh (MVP). Keep polling logic isolated in `usePolling` so WebSockets can replace it later without touching components.

## 4. Shared package (packages/shared)

- Single source of truth for **zod schemas + inferred types** of API DTOs (ticket, crew, project, epic, sprint, auth).
- Both `apps/api` (validation) and `apps/web` (client typing) import from here. Never duplicate a schema.

## 5. Database & Docker

- Postgres **latest** via `docker-compose.yml`: named volume for data, `5432:5432` port mapping, `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` defaults overridable via `.env`.
- Drizzle migrations committed in `apps/api/drizzle/`; `pnpm db:migrate` runs them. No manual SQL drift.
- App ships as a Docker image; `docker compose up` must bring up the full stack with zero manual steps.

## 6. Definition of done (every change)

- [ ] `pnpm -r typecheck` and `pnpm -r lint` pass
- [ ] `pnpm -r test` passes (Vitest; use cases and critical frontend logic covered)
- [ ] Tests that need a database run against an **ephemeral database** (created + migrated at suite start, dropped at suite end). Tests must never touch the dev/prod database.
- [ ] New API inputs validated by zod schemas in `packages/shared`
- [ ] `docker compose up` still works
- [ ] No scope leak into v1 (check intent doc §Out of scope)

## 7. Conventions

- Commits: conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`…), one logical change per commit.
- Naming: entities singular PascalCase in domain (`Ticket`), tables snake_case plural (`tickets`), files kebab-case except Vue components (PascalCase).
- When in doubt about scope, re-read `docs/intent/yagtda-app.md` — and ask, do not invent.
