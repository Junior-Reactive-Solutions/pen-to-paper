# Decision Log

Format: **Decision** · Why · Rejected alternatives · Status (`accepted`, `provisional`, `superseded`).
Provisional decisions use the brief's recommended default so Phase 0 can proceed. They must be confirmed with the user before the phase that depends on them.

---

### D-001 · Local development uses the 78xx port series — accepted (2026-12-17)

- Web 7800, API 7801, Storybook 7806, Drizzle Studio 7810, Postgres 7832.
- **Why:** the user asked for 78xx so this project never collides with their other running projects (30+ Docker containers are active on this machine).
- **Rejected:** framework defaults (5173, 3000, 5432).

### D-002 · Monorepo with pnpm workspaces + Turborepo — accepted (2026-12-17)

- `apps/web`, `apps/api`, `packages/{db,shared,ui}`; `packages/editor` arrives in Phase 3.
- **Why:** shared Zod schemas and types between web and API; one CI; Turbo caches tasks for free.
- **Rejected:** separate repos (duplicated types, two CI setups); Nx (heavier than needed).

### D-003 · Local Postgres 17 in Docker on port 7832 — accepted (2026-12-17)

- Container `pen-to-paper-db`, volume `pen-to-paper-pgdata`.
- **Why:** Docker is already installed; matches Neon's Postgres 17; no cloud resource needed for local work.
- **Rejected:** PGlite (fine for tests, but less faithful to Neon for extensions and connection behaviour); a Neon dev branch for local work (needs network and the free compute budget).

### D-004 · API is Hono on Node, deployed to Render — accepted (2026-12-17)

- **Why:** user-specified host. Hono keeps the option to move to Vercel Functions if cold starts hurt.
- **Rejected:** Express (no first-class typed RPC/OpenAPI), Next.js API routes (would make Render redundant).

### D-005 · Web calls the API through same-origin `/api` — accepted (2026-12-17)

- Locally: Vite proxies `/api` → `http://localhost:7801`. In production: Vercel rewrites `/api/*` → Render.
- **Why:** first-party cookies for auth, no CORS, no third-party-cookie breakage on Safari.

### D-006 · Open decisions from the brief (Section 12), defaulted — provisional (2026-12-17)

| #   | Question                           | Provisional default                                    | Needed by      |
| --- | ---------------------------------- | ------------------------------------------------------ | -------------- |
| 1   | Image host                         | Cloudinary free tier                                   | Phase 2        |
| 2   | API cold starts                    | Accept Render Free with local-first saving and warm-up | Phase 0 deploy |
| 3   | Lamplight dark theme in v1         | Yes                                                    | Phase 1        |
| 4   | Likes                              | Anonymous per device in v1                             | Phase 5        |
| 5   | Author pen name and bio            | Placeholder "The Author"                               | Phase 5        |
| 6   | Tagline, share copy, custom domain | Brief's draft copy; `*.vercel.app`                     | Phase 5        |
| 7   | Palette sign-off, blush accent     | "Ink, Sepia & Paper" with blush                        | Phase 1        |
