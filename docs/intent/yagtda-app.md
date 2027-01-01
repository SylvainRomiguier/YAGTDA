# Statement of Intent — YAGTDA

> Status: **CONFIRMED** (explicit yes, interview of 2026-06)
> This document is the source of truth for *why* and *what*. The technical contract lives in [AGENTS.md](../../AGENTS.md), the detailed MVP spec in [docs/spec/yagtda-mvp.md](../spec/yagtda-mvp.md).

## Outcome

A pnpm-workspaces monorepo (TypeScript end-to-end) for a simple, highly visual Jira-lite "Get Things Done" app.

**First deliverable:** the markdown contract (`AGENTS.md`) that future AI agents must respect, before any code is written.

## Stack (non-negotiable)

| Layer | Choice |
| --- | --- |
| Monorepo | pnpm workspaces, TypeScript strict on both ends |
| Backend | Fastify + Zod, SOLID, OOP design patterns, **hexagonal architecture** |
| ORM / DB | Drizzle + PostgreSQL (latest, via Docker Compose) |
| Frontend | Vue 3, Composition API (`<script setup lang="ts">`), **atomic design**, Vuetify (Material Design) |
| Delivery | App as Docker image + `docker-compose.yml` (Postgres: named volume, port mapping, default creds, DB name) |

## MVP scope

- Authentication + authorizations (multi-user)
- Crews (teams) → collaborative work on projects
- Tickets: **task / bug / user story**, with time estimation (a field, in hours)
- Kanban board with **drag and drop** across statuses
- Epics grouping tickets; backlog; sprint = simple assignment field
- UX reference: **Linear's workflow + Trello's board UX** — icon-driven, very visual, usable with zero manual

## User

- Today: the owner (solo project)
- Later: a company → multi-user auth/authorizations from day one, no shortcuts

## Why now

Architectural premises must be locked in writing **before** agents write code, so nothing drifts.

## Success

1. The contract doc exists and is respected by all generated code.
2. The monorepo scaffolds cleanly (`pnpm install`, typecheck, lint, tests green).
3. `docker compose up` yields a running stack (Postgres + app).

## Constraint

Simple, very visual, drag-and-drop, icon-driven, zero-manual usability.

## Out of scope (v1)

- WebSockets / real-time sync → **polling/refresh** instead (see future backlog)
- Time-*tracking* module (estimation is a field only)
- Mobile / desktop apps
- Third-party integrations
- Advanced analytics / reporting

## Future versions backlog

Recorded here so it is never forgotten, never silently implemented in v1:

- [ ] Real-time collaboration via WebSockets (replace polling)
- [ ] Time tracking (start/stop timers, logged hours vs estimate)
- [ ] Sprints beyond a simple field (planning, velocity, burndown)
- [ ] Notifications (in-app, then email)
- [ ] Project-level roles / finer-grained permissions
- [ ] Analytics & dashboards
- [ ] Search & filters (saved views)
- [ ] Attachments & comments on tickets
