# Project Log

Newest entry last. Format is defined in `docs/MASTER_PROMPT.md`, Section 7.

---

### 2026-12-17: Master brief and colour research

**What was done:** Studied _A Dictionary of Color Combinations_, chose the "Ink, Sepia & Paper" palette, and wrote the master brief.
**How it was done:** Extracted colour swatches and OCR text from the scanned PDF with Python (`pypdf`, Pillow), white-balanced sampled swatches, and mapped them to the 60/30/10 rule.
**Where (files/components):** `docs/MASTER_PROMPT.md`.
**Why this approach:** The PDF could not be rendered directly (see C-001), so colours were read from its colour layer plus the OCR names and CMYK values.
**Challenges faced:** C-001 (PDF decoding).
**Solutions tried:** Standard page render; image extraction with masks.
**Solution chosen:** Background colour layer only, plus OCR text.
**Next steps:** Phase 0.

---

### 2026-12-17: Phase 0, foundations

**What was done:**

- Git repo initialised with remote `origin` = `Junior-Reactive-Solutions/pen-to-paper` (the GitHub repo is still empty; nothing pushed).
- pnpm + Turborepo monorepo: `apps/web`, `apps/api`, `packages/{db,shared,ui}`.
- Local Postgres 17 in Docker (`pen-to-paper-db`, port 7832). First Drizzle migration applied: `books`, `sections`, `poems`, `ideas` plus enums.
- Hono API on 7801 with `GET /health` (checks the database and counts applied migrations).
- Web app on 7800: window-style shell, design tokens, fonts (Fraunces, Figtree, Literata), and a live progress page (connection status, ports, colour plan, roadmap). Phone layout drops the window frame; tablet and up show it.
- GitHub files written: CI, CodeQL, dependency review, Dependabot, issue forms, PR template, `SECURITY.md`, `README.md`.
- 12 tests (shared 5, API 3, web 4), ESLint, Prettier, typecheck and production build all pass locally. The built API bundle was smoke-tested.
  **How it was done:** `docker compose` for the database; `drizzle-kit generate` then a `tsx` migrate script; Vite proxy `/api` to 7801 to mirror the Vercel rewrite to Render; verified the page in the in-app browser at phone, tablet and laptop widths.
  **Where (files/components):** repo root configs; `apps/api/src/app.ts`; `packages/db/src/schema.ts`; `packages/ui/src/tokens.css`; `apps/web/src/App.tsx` and `components/`; `.github/`.
  **Why this approach:** Same-origin `/api` in development and production keeps auth cookies first-party. A `/health` endpoint that reports database state doubles as the Render warm-up call and the dev progress check.
  **Challenges faced:**
- `typescript-eslint` does not yet support TypeScript 7, which npm installs by default. Pinned TypeScript to `~6.0.3`.
- Workspace packages importing `@ptp/shared` and `drizzle-orm` without declaring them failed at runtime (pnpm does not hoist). Declared them.
- `vitest run` exits non-zero when a package has no tests, which would have failed CI. Added real tests to `@ptp/shared`.
- Web test suite takes about a minute on this machine (import time; likely antivirus scanning `node_modules`).
  **Solutions tried / chosen:** see above; each fixed at the cause.
  **Not done in Phase 0 (needs the user):**
- Nothing is pushed to GitHub. Branch rulesets, labels, the Projects board and milestones need the repo to have content first.
- Vercel, Render and Neon projects are not created (these are outward-facing and, for Neon and Render, tied to free-tier accounts).
- Workflows from the brief that need deployed targets or secrets (e2e, Lighthouse, Neon branch per PR, migrate-and-deploy, release-please, Storybook pages, health cron, backups) arrive with the phase that needs them.
- Open decisions D-006 are on their provisional defaults and still need the user's confirmation.
  **Next steps:** Confirm the push to GitHub and cloud project creation; then Phase 1 (design system and Motion Lab).

**Run it:** `pnpm db:up`, `pnpm db:migrate`, `pnpm dev`, then open http://localhost:7800.
