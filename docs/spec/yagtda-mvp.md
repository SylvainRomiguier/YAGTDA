# MVP Spec — YAGTDA

> Contract: [AGENTS.md](../../AGENTS.md) · Intent: [docs/intent/yagtda-app.md](../intent/yagtda-app.md)
> Scope: v1 only. Everything below is in; the intent doc's out-of-scope list is out.

## 1. Personas & permissions

| Role | Scope | Can |
| --- | --- | --- |
| User | own account | register, login, join/leave crews by invite |
| Crew member | one crew | view & edit all projects/tickets of the crew's crews |
| Crew admin | one crew | everything a member can + manage members & roles, delete projects |

MVP keeps authorization at **crew level** (member/admin). Project-level roles are future backlog.

## 2. Domain model

```text
User        1──n CrewMember n──1 Crew
Crew        1──n Project
Project     1──n Epic          (epic optional per ticket)
Project     1──n Sprint        (sprint optional per ticket)
Project     1──n Ticket
Ticket      n──1 User?         (assignee, optional)
Ticket      n──1 Epic?  n──1 Sprint?
```

### Entities (Drizzle tables)

| Table | Key fields |
| --- | --- |
| `users` | id, email (unique), password_hash, display_name, created_at |
| `crews` | id, name, slug, created_at |
| `crew_members` | crew_id, user_id, role (`member`\|`admin`), joined_at — PK (crew_id, user_id) |
| `invites` | crew_id, email, token, expires_at |
| `projects` | id, crew_id, name, color, description, created_at |
| `epics` | id, project_id, name, color, icon |
| `sprints` | id, project_id, name, starts_on, ends_on, status (`planned`\|`active`\|`closed`) |
| `tickets` | id, project_id, number (per-project counter), title, description, **type** (`task`\|`bug`\|`story`), **status** (`backlog`\|`todo`\|`in_progress`\|`done`), priority (`low`\|`medium`\|`high`\|`urgent`), estimate_hours (decimal, nullable), assignee_id (nullable), epic_id (nullable), sprint_id (nullable), position (float, for board ordering), created_at, updated_at |

### Ticket workflow (the only state machine)

```text
backlog ⇄ todo ⇄ in_progress → done
                 (any → done, done → in_progress allowed; drag-and-drop enforces adjacency-free moves)
```

Statuses are the kanban columns. `backlog` tickets not assigned to a sprint live in the Backlog view.

## 3. API surface (REST, `/api/v1`, JSON)

All bodies/params validated by zod schemas from `packages/shared`. Auth = `Authorization: Bearer <access>` except register/login/refresh.

| Method & path | Use case | Notes |
| --- | --- | --- |
| `POST /auth/register` | Register | email + password + display_name |
| `POST /auth/login` | Login | returns access + refresh |
| `POST /auth/refresh` | Refresh token | rotates refresh |
| `GET /auth/me` | Current user | |
| `GET/POST /crews` | List / create crews | |
| `GET/PATCH/DELETE /crews/:id` | Read / rename / delete | admin |
| `GET/POST/DELETE /crews/:id/members` | List / remove members | admin; join via invite |
| `POST /crews/:id/invites` · `POST /invites/accept` | Invite by email / accept | |
| `GET/POST /crews/:id/projects` | List / create projects | |
| `PATCH/DELETE /projects/:id` | Update / delete | admin |
| `GET/POST /projects/:id/epics` · `PATCH/DELETE /epics/:id` | Epic CRUD | |
| `GET/POST /projects/:id/sprints` · `PATCH /sprints/:id` | Sprint CRUD + activate/close | |
| `GET /projects/:id/tickets?status=&assignee=&epic=&sprint=` | List (board + filters) | ordered by position |
| `POST /projects/:id/tickets` | Create | type, title, estimate… |
| `PATCH /tickets/:id` | Update fields | assignee, epic, sprint, estimate, priority, type |
| `PATCH /tickets/:id/move` | `{status, position}` | drag-and-drop endpoint |
| `DELETE /tickets/:id` | Delete | |

Conventions: errors as `{ error: { code, message } }`; list endpoints paginated when > 200 rows (cursor on position/created_at).

## 4. Frontend — pages & flows (atomic design)

| Route | Page | Key organisms |
| --- | --- | --- |
| `/login`, `/register` | AuthPage | atoms: form fields, buttons |
| `/crews` | CrewListPage | molecules: crew cards |
| `/crews/:crewId` | CrewDashboard | organisms: project grid, sidebar nav |
| `/projects/:id/board` | **BoardPage** | organisms: `KanbanBoard` (4 columns), `TicketCard`, `TicketDrawer` |
| `/projects/:id/backlog` | BacklogPage | grouped list, drag into/out of sprints |
| `/projects/:id/settings` | ProjectSettings | epics & sprints management |

Core flows (must work with zero manual):

1. **Register → create crew → create project → create ticket → drag it across columns.** Under 2 minutes, no reading.
2. Drag a ticket between columns → optimistic move, `PATCH /tickets/:id/move`, revert on error.
3. Ticket drawer (slide-over): edit title/description/type/priority/estimate/assignee/epic/sprint.
4. Filter bar: by assignee, epic, sprint, type — icon chips, one click.
5. Polling: board refetches every ~15 s (isolated in `usePolling`); manual refresh button.

Visual language (Linear + Trello reference):

- Ticket **type** = icon + color: task ▢ blue, bug 🐞 red, story ★ purple.
- **Priority** = icon chip: urgent ⚡, high ↑, medium =, low ↓.
- Cards show: type icon, title, epic chip, assignee avatar, estimate, sprint chip. Nothing else — density like Trello.
- Epics group columns visually (colored left border / group header toggle).
- Empty states with illustration + single primary action button.

## 5. Non-functional

- `docker compose up` → Postgres (latest, named volume, `5432:5432`, defaults via `.env`) + api + web, no manual steps.
- API stateless (JWT), horizontally scalable later; polling budget ≤ 1 req/15 s per open board.
- Passwords hashed (bcrypt ≥ 10 rounds or argon2id); refresh tokens rotate.
- Vitest: use-case unit tests (domain logic, no DB), repository tests against real Postgres (testcontainers or compose service), frontend: store + DnD composable tests.

## 6. Acceptance criteria (MVP = done when…)

- [ ] A new user can register, log in, create a crew, invite a second user who joins as member.
- [ ] A member creates a project, epics, sprints, and tickets of all 3 types with estimates.
- [ ] Board shows 4 status columns; tickets drag-and-drop between any columns; order persists after reload; concurrent-ish stale moves fail gracefully (revert + refetch).
- [ ] Assigning a ticket to a sprint removes it from Backlog view and shows the sprint chip.
- [ ] Filters (assignee/epic/sprint/type) work in one click and are URL-synced.
- [ ] A non-member cannot read or mutate any crew resource (403), enforced in use cases.
- [ ] `pnpm -r typecheck && pnpm -r lint && pnpm -r test` green; `docker compose up` serves the app end-to-end.
