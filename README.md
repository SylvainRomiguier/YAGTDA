# YAGTDA

**Y**et **A**nother **G**et **T**hings **D**one **A**pp — a simple, highly visual Jira-lite project-management app. Crews collaborate on projects; tickets (task / bug / story) move on a drag-and-drop kanban, grouped by epics, planned in sprints or the backlog.

## Prerequisites

- **Node.js** ≥ 22.12
- **pnpm** — `corepack enable` is enough (the repo pins `pnpm@11.3.0`)
- **Docker** + Docker Compose

## Install

```bash
git clone git@github.com:SylvainRomiguier/YAGTDA.git
cd YAGTDA
pnpm install

cp .env.example .env
# set a real JWT secret (min 32 chars):
#   JWT_SECRET=*** rand -hex 32
```

## Run

### Option A — Docker Compose (full stack)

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

# 3. Start the API (http://localhost:3000) and the web app
#    (http://localhost:5173, proxying /api to the API) — two terminals:
pnpm dev:api
pnpm dev:web
```

## Useful commands

| Command                                      | What it does                                        |
| -------------------------------------------- | --------------------------------------------------- |
| `pnpm dev:api`                               | API dev server (tsx watch)                          |
| `pnpm dev:web`                               | Web dev server (Vite)                               |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | Checks across all workspaces                        |
| `pnpm --filter @yagtda/api test:db`          | Integration tests against an **ephemeral** database |
| `pnpm --filter @yagtda/api db:generate`      | Generate a Drizzle migration after schema changes   |
| `pnpm --filter @yagtda/api db:migrate`       | Run pending migrations                              |

## Documentation

- [AGENTS.md](AGENTS.md) — technical contract (architecture, conventions, definition of done)
- [docs/intent/yagtda-app.md](docs/intent/yagtda-app.md) — intent & scope
- [docs/spec/yagtda-mvp.md](docs/spec/yagtda-mvp.md) — MVP spec

## License

See [LICENSE](LICENSE).
