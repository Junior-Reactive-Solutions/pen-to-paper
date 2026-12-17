# Pen to Paper

A writing studio and little library for novels and poems: write, edit, preview, publish, and share with readers.

- **Studio:** library shelf, chapters, Creative Box, eight poem genres with images and designs.
- **Reading Room:** public catalogue and reader. Paid reading comes later.
- **Stack:** React, Hono, PostgreSQL (Drizzle). Hosted on Vercel (web and API) and Neon free tiers. API docs at `/api/docs`.

The full project brief is in [`docs/MASTER_PROMPT.md`](docs/MASTER_PROMPT.md). Progress is logged in [`docs/PROJECT_LOG.md`](docs/PROJECT_LOG.md).

## Run it locally

Needs Node 22+, pnpm 10 and Docker. Ports use the 78xx series so other projects are not disturbed.

```powershell
pnpm install
pnpm db:up        # Postgres on 7832
pnpm db:migrate
pnpm dev          # web on 7800, API on 7801
```

Open http://localhost:7800.

| Port | Service             |
| ---- | ------------------- |
| 7800 | Web app             |
| 7801 | API                 |
| 7806 | Storybook (Phase 1) |
| 7810 | Drizzle Studio      |
| 7832 | Postgres            |
