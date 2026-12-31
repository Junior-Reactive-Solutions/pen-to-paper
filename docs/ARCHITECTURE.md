# Architecture

## System overview

```
Browser (React SPA, PWA)
   │  same-origin /api/*  (first-party cookies)
   ▼
Vercel (Hobby)                         local: Vite dev server :7800
   ├─ static SPA                              └─ proxy /api → :7801
   ├─ Functions: /og/*, meta injection for /, /read/**
   └─ /api/* → Vercel Function (Hono)
            ▼
Vercel Functions — Hono API (same project)  local: :7801
   ├─ Better Auth (Phase 2)
   ├─ Drizzle ORM ──► Neon Postgres 17   local: Docker Postgres 17 :7832
   └─ pictures in the database, or Cloudinary if its keys are set
```

## Repository layout

| Path              | Purpose                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `apps/web`        | Vite + React 19 SPA. App shell, studio, Reading Room.                                     |
| `apps/api`        | Hono API on Node. `/health`, later auth and CRUD.                                         |
| `packages/db`     | Drizzle schema, SQL migrations, migrate and seed scripts.                                 |
| `packages/shared` | Constants and Zod schemas shared by web and API (genres, statuses, ports).                |
| `packages/ui`     | Design tokens (`tokens.css`), and in Phase 1 the primitives and the 10 motion components. |
| `docs/`           | Mandatory documentation.                                                                  |
| `.github/`        | CI, security scanning, Dependabot, issue forms, PR template.                              |

## Request flow (local)

1. The browser loads `http://localhost:7800`.
2. The app calls `/api/health`; Vite proxies it to `http://localhost:7801/health`.
3. The API runs `select 1` against Postgres on `localhost:7832` and reports latency and the applied migration count.

## Environment variables

| Variable       | Where           | Example (local)                                              |
| -------------- | --------------- | ------------------------------------------------------------ |
| `DATABASE_URL` | API, db scripts | `postgres://pentopaper:pentopaper@localhost:7832/pentopaper` |
| `API_PORT`     | API             | `7801`                                                       |
| `WEB_ORIGIN`   | API             | `http://localhost:7800`                                      |

`.env.example` is committed; real `.env` files are not.

## Key design decisions

See `docs/DECISIONS.md` (D-001 to D-006).
