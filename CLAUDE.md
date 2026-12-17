# Pen to Paper — Claude Instructions

## Project context

A private writing studio (novels, poems, Creative Box) and a public Reading Room for one author.
React + PostgreSQL, hosted on Vercel (web and API, as Vercel Functions) and Neon (DB) free tiers.
The full brief is in `docs/MASTER_PROMPT.md`. Read it before any feature work.

## Current phase

**Phase 1 — Design system and Motion Lab** (1a, 1b and 1c built; awaiting the author's review). **Phase 2 API built**; **Phase 3, 4 and 5 built** (editor, library, book workspace, notes, preview, Creative Box, Trash); see PROJECT_LOG. See `docs/PROJECT_LOG.md` for where the last session stopped.

## Local ports (78xx series, so other projects are never disturbed)

| Port | Service                                                |
| ---- | ------------------------------------------------------ |
| 7800 | Web (Vite dev server)                                  |
| 7801 | API (Hono on Node)                                     |
| 7806 | Storybook "Motion Lab" (Phase 1)                       |
| 7810 | Drizzle Studio                                         |
| 7832 | Local Postgres 17 (Docker container `pen-to-paper-db`) |

Never change these to common ports (3000, 5173, 5432, 8080).

## Commands

```
pnpm install
pnpm db:up          # start local Postgres on 7832 (Docker)
pnpm db:migrate     # apply Drizzle migrations
pnpm --filter @ptp/api seed   # create the author account (needs AUTHOR_EMAIL, AUTHOR_PASSWORD in env)
pnpm dev            # web on 7800 + API on 7801
pnpm lint | pnpm typecheck | pnpm test | pnpm build
```

## Tech stack

pnpm workspaces + Turborepo · Vite + React 19 + TypeScript (strict) · Tailwind CSS v4 · Motion · Phosphor Icons ·
Hono (Node) · Drizzle ORM · PostgreSQL 17 · Vitest · Playwright.

## Non-negotiables

- No emojis in UI, copy, commits or user-facing docs. Use Phosphor icons.
- Colours only from the tokens in `packages/ui/src/tokens.css` (derived from _A Dictionary of Color Combinations_). Follow 60/30/10: paper 60, sepia 30, ink 10 (blush at most 2 %, inside the 10).
- Every animation respects `prefers-reduced-motion`.
- Never commit secrets, `.env` files, manuscripts or database dumps. The repo is public.
- Never lose a word: any editor work must save locally first, then sync.

## Working rules

- Check `docs/PROJECT_LOG.md` before starting; append a session entry before stopping.
- Record decisions in `docs/DECISIONS.md` and problems in `docs/CHALLENGES.md`.
- Use the brainstorming skill before new features, TDD for implementation, and verification-before-completion before claiming done.
- Verify UI changes at phone (390), tablet (768) and laptop (1280) widths, in light and dark.
- If a requirement is unclear, state the assumption or ask. Do not guess.
