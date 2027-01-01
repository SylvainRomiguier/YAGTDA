# YAGTDA

**Y**et **A**nother **G**et **T**hings **D**one **A**pp — a simple, highly visual Jira-lite project-management app.

Crews collaborate on projects; tickets (task / bug / story) move on a drag-and-drop kanban, grouped by epics, planned in sprints or the backlog. UX reference: **Linear's workflow + Trello's board UX** — icon-driven, usable with zero manual.

> Intent & scope: [docs/intent/yagtda-app.md](docs/intent/yagtda-app.md) · MVP spec: [docs/spec/yagtda-mvp.md](docs/spec/yagtda-mvp.md) · Technical contract: [AGENTS.md](AGENTS.md)

## Stack

| Layer    | Tech                                                              |
| -------- | ----------------------------------------------------------------- |
| Frontend | Vue 3 (Composition API) + Vuetify + Pinia + vue-draggable-plus    |
| Backend  | Fastify 5, hexagonal architecture (domain / application / infra)  |
| Database | Postgres + Drizzle ORM (migrations committed in `apps/api/drizzle`)|
| Shared   | `packages/shared` — zod schemas + TS types used by both ends      |
| Tooling  | pnpm workspaces, TypeScript strict, ESLint, Vitest, Docker        |

## Prerequisites

- **Node.js** ≥ 22.12
- **pnpm** (this repo pins `pnpm@11.3.0` via the `packageManager` field — `corepack enable` is enough)
- **Docker** + Docker Compose (for Postgres and/or the full stack)

## Install

```bash
git clone git@github.com:SylvainRomiguier/YAGTDA.git
cd YAGTDA
pnpm install

cp .env.example .env
# then set a real JWT secret (min 32 chars):
#   JWT_SECRET=*** rand -hex 32
```

## Run it

### Option A — Docker Compose (full stack, zero manual steps)

```bash
docker compose up --build
```

Brings up Postgres, the API, and the web SPA (nginx proxying `/api` → API).
Open **http://localhost:8080**.

### Option B — Local development

```bash
# 1. Database only
docker compose up -d db

# 2. Apply migrations
pnpm --filter @yagtda/api db:migrate

# 3. Start the API (http://localhost:3000) and the web app (http://localhost:5173,
#    which proxies /api to the API) — two terminals:
pnpm dev:api
pnpm dev:web
```

## Useful scripts

| Command                  | What it does                                        |
| ------------------------ | --------------------------------------------------- |
| `pnpm dev:api`           | API dev server (tsx watch)                          |
| `pnpm dev:web`           | Web dev server (Vite)                               |
| `pnpm typecheck`         | Typecheck all workspaces                            |
| `pnpm lint`              | Lint all workspaces                                 |
| `pnpm test`              | Unit tests (Vitest)                                 |
| `pnpm --filter @yagtda/api test:db` | Integration tests against an **ephemeral** database |
| `pnpm --filter @yagtda/api db:generate` | Generate a Drizzle migration after schema changes |
| `pnpm --filter @yagtda/api db:migrate`  | Run pending migrations                    |

## Project layout

```text
apps/
  api/            Fastify backend — hexagonal architecture
    src/domain/         entities, value objects, business rules (no I/O)
    src/application/    use cases (one class per use case) + ports
    src/infrastructure/ Drizzle repositories, Fastify routes, JWT, bcrypt
  web/            Vue 3 frontend — atomic design
    src/components/     atoms → molecules → organisms → templates → pages
    src/composables/    useTickets, useDragAndDrop, usePolling…
    src/stores/         Pinia: auth, crew, project, board
packages/
  shared/         zod schemas + inferred types (single source of truth)
docker/           Dockerfiles
docs/             intent & MVP spec
```

Before contributing code, read **[AGENTS.md](AGENTS.md)** — it defines the non-negotiables (strict TS, hexagonal backend, atomic frontend, zod at every boundary, no v1 scope leaks).

## Contributing

### 1. Branch off `main`

Use a short-lived branch named after the change:

```bash
git switch main && git pull
git switch -c feature/ticket-labels     # or fix/…, refactor/…, chore/…
```

### 2. Make the change, keep it verifiable

- One logical change per commit; conventional commit messages (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).
- Validate every new API input with a zod schema in `packages/shared` — never duplicate schemas.
- Keep the definition of done green:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

### 3. Commit

```bash
git add -p
git commit -m "feat(web): ticket labels with color+icon coding"
```

### 4. Push

```bash
git push -u origin feature/ticket-labels
```

### 5. Open a pull request

```bash
gh pr create --base main --head feature/ticket-labels
```

…or via the GitHub web UI. The PR should explain *why*, list what changed, and confirm the definition-of-done checklist (typecheck / lint / test / `docker compose up` still works).

> **SSH note:** if you have several GitHub accounts on this machine, make sure the key your SSH config uses for `github.com` matches the account with push access to this repo (see `Host github-personal` in `~/.ssh/config` or point the remote at an alias: `git remote set-url origin git@github-personal:SylvainRomiguier/YAGTDA.git`).

## License

See [LICENSE](LICENSE).