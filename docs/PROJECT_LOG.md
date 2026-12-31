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
- Vercel and Neon projects: see the next entry. Render is dropped (D-007).
- Workflows from the brief that need deployed targets or secrets (e2e, Lighthouse, Neon branch per PR, migrate-and-deploy, release-please, Storybook pages, health cron, backups) arrive with the phase that needs them.
- Open decisions D-006 are on their provisional defaults and still need the user's confirmation.
  **Next steps:** Confirm the push to GitHub and cloud project creation; then Phase 1 (design system and Motion Lab).

**Run it:** `pnpm db:up`, `pnpm db:migrate`, `pnpm dev`, then open http://localhost:7800.

### 2026-12-17 — Neon, Vercel Functions, Swagger docs, shortcuts

**What was done:** Neon project `pen-to-paper` (Postgres 17, us-east-1) created and the first migration applied (4 tables). API moved to Vercel Functions (Render dropped). OpenAPI 3.1 plus a themed Swagger UI at `/api/docs`. Mac title bar with traffic lights removed. Keyboard shortcut system with a help sheet, Paper/Lamplight theme switch and sidebar toggle.
**How it was done:** `@hono/zod-openapi` routes under `/api`; `apps/api/src/vercel.ts` bundled by tsup to `/api/index.js`; `vercel.json` for build and rewrites; `lib/shortcuts.ts` engine with protected essentials. Tests: API 5, web 29, shared 5.
**Where (files/components):** `apps/api/src/{app,docs,vercel,server}.ts`, `apps/api/tsup.config.ts`, `vercel.json`, `packages/db/src/client.ts`, `apps/web/src/{App.tsx,lib/shortcuts.ts,hooks/*,components/ShortcutSheet.tsx}`.
**Why this approach:** see D-007, D-008, D-009.
**Challenges faced:** the Vercel connector may not create projects (HTTP 403) and the CLI token had expired, so the project is created in the dashboard. The dashboard then asked for passkey or email-code identity verification, which only the author can complete. The importer defaults to a "Services" preset for this monorepo.
**Solutions tried:** connector create_project (with and without Git link); `vercel whoami`; dashboard import.
**Solution chosen:** dashboard import with Application Preset "Other" so `vercel.json` applies; then add `DATABASE_URL` (Neon pooled URL, sensitive) and redeploy.
**Next steps:** finish identity verification on Vercel and click Deploy; add `DATABASE_URL`; redeploy; verify `/api/health` and `/api/docs` on the live domain. Then Phase 1.

**Update, same day (deploy finished):** Vercel project `pen-to-paper` is live from `main`. `/api/health` returns ok with the Neon database reachable (1 migration), and the themed Swagger page loads at `/api/docs`.
**Two deploy fixes:** (1) `functions` in `vercel.json` was validated before the build created the file, so it was removed. (2) Vercel ignores function files generated into `api/` during the build, so a small `api/index.js` is committed and re-exports `apps/api/dist/vercel.js`.
**Open item:** Vercel Authentication (deployment protection) is on, so the deployment URL asks visitors to sign in. It must be turned off before the Reading Room is public (author's decision). `pen-to-paper.vercel.app` belongs to someone else; the project's own URL is `pen-to-paper-git-main-junior-reactives-projects.vercel.app` until a domain is chosen.
**Next steps:** Phase 1 (design system and Motion Lab), starting with the brainstorming skill.

### 2026-12-17 — Phase 1a: tokens, type scale, icons, app shell

**What was done:** colour tokens moved to OKLCH with a tested AA contrast rule for both themes; type scale; `Icon` wrapper; the studio shell (sidebar and floating dock from 768px, tab bar with a More sheet on phones); a shared `Sheet` dialog; routes for Library, Poems, Creative Box, Reading Room and a not-found page. The progress page stays at `/` until Phase 1c.
**How it was done:** test first, task by task, from `docs/superpowers/plans/2026-12-17-phase-1a-foundations-shell.md` (spec: `docs/superpowers/specs/2026-12-17-phase-1a-foundations-shell-design.md`). `packages/ui` gained Vitest, `color.ts`, `palette.ts`, `Icon.tsx`. react-router layout route `AppShell` owns theme, sidebar state and shortcuts. Tests: ui 74, web 45, api 5, shared 5 (129 in all).
**Where (files/components):** `packages/ui/src/{color,palette,Icon,tokens.css}`, `apps/web/src/shell/*`, `apps/web/src/pages/*`, `apps/web/src/hooks/{useMediaQuery,useSidebar}.ts`, `apps/web/src/App.tsx`, `apps/web/src/main.tsx`.
**Why this approach:** D-010 (palette) and D-011 (shell B, Phase 1 split).
**Challenges faced:** see C-002 (contrast gaps) and C-003 (jsdom file URLs).
**Verified in the browser:** 1280 and 768 (sidebar, dock, active section) and 375 (tab bar, More bottom sheet, focus back on More after Escape) in Paper and Lamplight; not-found page; no horizontal overflow; no new console errors after a clean reload. Reduced motion relies on `MotionConfig reducedMotion="user"` and the existing CSS rule; it was not emulated in the browser pane.
**Next steps:** Phase 1b, the Motion Lab (10 motion components, Storybook on 7806), starting with its own spec.

### 2026-12-17 — Phase 1b: Motion Lab

**What was done:** the 10 signature animations as tested components (SquashToggle, HoldToConfirm, Magnetic, PillTabs and GlidePill, SkeletonHandoff, ProgressButton, OriginMenu, SearchExpand, useVelocityTilt, LiquidHeart) with reduced-motion paths; Storybook "Motion Lab" on port 7806 with a theme switch and a reduced-motion switch in its toolbar; SquashToggle, GlidePill and SearchExpand wired into the shell.
**How it was done:** spec `docs/superpowers/specs/2026-12-17-phase-1b-motion-lab-design.md`; tests written first for each component. Tests: ui 110, web 49, api 5, shared 5 (169).
**Where (files/components):** `packages/ui/src/motion/*`, `packages/ui/.storybook/*`, `apps/web/src/shell/{Dock,TabBar,AppShell}.tsx`, `apps/web/src/index.css` (`@source` for the ui package).
**Why this approach:** D-012.
**Challenges faced:** the web app's Tailwind did not scan `packages/ui`, so the search results panel lost its positioning classes until `@source` was added. Test run times grew (jsdom plus a running Storybook), so long runs need generous timeouts.
**Verified in the browser:** search opens above the dock and shows "Nothing to search yet"; the toggle shows in the dock; the ink pill glides in the phone tab bar; stories load on 7806.
**Not verified:** every story's motion by eye (hold-to-confirm, magnetic, velocity tilt, heart wobble were exercised only by tests); no 60 fps trace on a throttled device; reduced motion checked by tests, not by an OS setting; the Storybook build (`build-storybook`) was not run; no GitHub Pages publish (needs a repository setting).
**Next steps:** Phase 1c (logo, OG image, favicons, landing page, design review).

### 2026-12-17 — Phase 1c: brand and landing

**What was done:** default share cards (1200x630, 1200x1200), favicon set (SVG, 32 px, apple-touch 180, app icons 192/512 and maskable), web manifest, robots.txt, Open Graph and Twitter tags, a standalone nib mark, and the public landing page at `/` (Magnetic call to action, shelf illustration, three feature cards, theme switch). Tab titles and `noindex` on studio pages.
**How it was done:** tests first for the landing page and meta behaviour; `pnpm brand` renders the images from the palette with headless Chrome. Tests: ui 110, web 55, api 5, shared 5 (175).
**Where (files/components):** `scripts/brand/build.mjs`, `apps/web/public/*`, `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/src/pages/Landing.tsx`, `hooks/usePageMeta.ts`, `App.tsx` routes.
**Why this approach:** D-013.
**Challenges faced:** no image library or Python on this machine, solved by rendering HTML in the installed browser; the share image needs an absolute URL before a domain exists.
**Self-review (not the full design-review skill, and not a Lighthouse run):** landing checked by eye at 1280 and 375 in Paper and Lamplight, no horizontal overflow. Known gaps: the 768 tablet width was viewed and is fine, and the hero heading now uses balanced wrapping; the nib is small inside the share card; the OG tagline repeats the meta description; no Lighthouse or axe run yet.
**Open items for the author:** pick a domain (then add `og:url` and canonical); Vercel Authentication still blocks visitors and scrapers, so share previews will not work until it is turned off.
**Next steps:** Phase 1 is complete pending your review. Phase 2 (editor and saving) starts with its own brainstorm.

### 2026-12-17 — Phase 2: design only

**What was done:** wrote the Phase 2 design (`docs/superpowers/specs/2026-12-17-phase-2-auth-data-api-design.md`): build order in ten steps, premortem risks, and four default decisions. Fixed CI: the Prettier check failed on `.claude/launch.json` for two pushes; it is green again at 38fb34d.
**Why no code:** Phase 2 needs a password the author must set, a Cloudinary account the author or developer must create, and a final security review. I should not do those unattended, so I stopped at the spec.
**Not verified:** the spec has not been reviewed by the author.
**Next steps:** the author reviews the spec and supplies the items listed in its last section; then step 2.1.

### 2026-12-17 — Phase 2: auth, data and API (built, awaiting review)

**What was done:** Better Auth sign-in with a seed script; 30 documented endpoints: books, chapters (prologue, chapters, interludes, epilogue), poems, ideas, trash (restore, 30-day purge, empty), search, finish chapter, promote idea, Cloudinary signed uploads, and the public Reading Room (novels, chapters, poems, search, anonymous hearts). Migration 0001 adds the auth tables, `author_id` foreign keys, revisions and likes. 49 API tests against a real Postgres, all passing.
**How it was done:** tests written per area, then fixed; `endpoint()` helper keeps validation and docs in step. CI gained a Postgres service.
**Where (files/components):** `apps/api/src/{auth,config,seed,util}.ts`, `apps/api/src/routes/*`, `apps/api/src/test/*`, `packages/db/src/schema.ts`, `packages/db/drizzle/0001_*.sql`, `.github/workflows/ci.yml`.
**Why this approach:** D-014.
**Security pass (my own, not the Opus review the brief asks for):** every studio query filters by author (a test proves another author's data is invisible); drafts and private work never appear in public routes or public search (tested); input is whitelisted by zod; request size capped at 4 MB; security headers on; cookies are httpOnly, SameSite Lax, Secure in production; sign-up refused; likes store only a hash. Residual risks: Better Auth's sign-in rate limit uses in-memory storage, weak on serverless (move it to the database before launch); my rate limiter trusts `x-forwarded-for`; no CSRF token beyond SameSite and Better Auth's origin check; no audit of dependency versions beyond Dependabot.
**Challenges faced:** none blocking. Drizzle changed `author_id` from uuid to text in the migration; safe because the tables were empty.
**Not verified:** the Neon database has not had migration 0001 applied; Vercel has no `BETTER_AUTH_SECRET`, so the deployed API reports studio routes as 503 until you add it; no OpenAPI validator run beyond Swagger UI loading it; Cloudinary upload against the real service; the web app is not yet connected to sign-in or search (step 2.9 is not done).
**Needed from the author:** run the seed with your own password; add `BETTER_AUTH_SECRET` (and the three Cloudinary values) on Vercel; approve applying the migration to Neon.
**Next steps:** sign-in screen and wiring Ctrl+K search to the API; the Opus security review; then Phase 3 (writing studio).

### 2026-12-17 — Phase 2.9: sign-in and search wired to the web app

**What was done:** `/sign-in` page (noindex; wrong-password, unreachable and rate-limit messages), session helpers, and Ctrl+K search now queries `/api/studio/search` with a 250 ms pause, grouped as Novels, Chapters, Poems, Ideas; a 401 shows "Sign in to search your work". Web tests 62 (was 55).
**Verified in the real browser against the local API:** signed in with a throwaway local account, created a book and a poem, and Ctrl+K returned both, grouped. The throwaway data and account were then deleted from the local database.
**Not done:** studio pages are not yet guarded by sign-in (they are still placeholders; add the guard with the first real screen in Phase 3); picking a search result does not navigate yet (no detail screens exist); no sign-out button.

### 2026-12-17 — Phase 3a: editor and local-first saving

**What was done:** Tiptap v3 manuscript editor (headings, bold, italic, underline, strike, highlight, links, quotes, lists, alignment, scene break, undo and redo, word and character counts) on a Literata page; Dexie draft store; sync engine (local write first, server within 1.5 s, retry with backoff, immediate retry on reconnect, never auto-resolves a conflict); `/studio/chapters/:id` Write page with title, save status (Saved, Saving, Offline, Edited somewhere else, Sign in to sync) and a conflict banner with two explicit choices. Web tests 95 (was 62).
**How it was done:** spec first, then engine tests (17, including network failure, closed tab, typing during a save, sign-out, all three conflict paths), then editor and page tests.
**Where (files/components):** `apps/web/src/editor/*`, `apps/web/src/pages/WritePage.tsx`, route in `App.tsx`, `editor.css`.
**Verified in the real browser (local API, throwaway account, since deleted):** typed, cut the network with fetch rejecting, kept typing: all 94 characters were in IndexedDB, status read "Offline. Kept safe on this device"; restored the network and fired `online`: the server received the full text (16 words), status "Saved". Phone width (375) wraps the toolbar with no sideways scroll.
**Bugs found while verifying:** the word count showed 0 for an existing chapter until the first edit (fixed, with a test); a stale Vite dependency cache (C-004).
**Not done / not verified:** the brief's Playwright test (Playwright is not set up; planned for 3b); light theme and 768 width of the editor not viewed; the formatting toolbar is not yet pinned above the phone keyboard; inline images with captions, bubble menus, focus and typewriter modes; no real second device for a genuine 409; a very large chapter was not load-tested; studio routes are still not sign-in guarded (the Write page handles 401 itself).
**Next steps:** 3b library shelf, book workspace (Binder, Finish and next chapter, reorder), cover upload, Playwright flow.
**Bundle sizes (gzip):** editor chunk 141 KB (budget 150 KB, lazy-loaded, met). Main app chunk 222 KB against the brief's 180 KB for the library route: over budget. Likely contributors are the motion library, Radix, Phosphor and the Motion Lab components pulled into the shell; to be trimmed (route-level code splitting, icon imports) before launch.

### 2026-12-17 — Phase 3b and 3c: library, book workspace, planning tools

**What was done:** studio sign-in gate; Library shelf with made-from-title covers; book workspace with Chapters (add, prologue, epilogue, reorder, trash), Outline cards, Story Notes (5 kinds), Preview (paged, drop caps), Settings (details, cover cloth, ornament and picture upload, hold-to-delete); Finish and next chapter and a History sheet on the Write page; Creative Box (capture, favourite, promote to book or poem); Trash with restore and press-and-hold empty; Ctrl+K results now navigate. API: notes, manuscript, revisions list and restore, chapterCount on the shelf (7 new tests, 56 total). Web tests 119. `pnpm e2e` Playwright flow.
**How it was done:** API first with tests against real Postgres, then web foundation (http client, hooks, cover, pagination with tests), then screens, then the real-browser flow. Spec: `docs/superpowers/specs/2026-12-17-phase-3bc-library-workspace-design.md`.
**Where (files/components):** `apps/api/src/routes/workspace.ts`, `packages/db` (notes table, migration 0002), `apps/web/src/pages/{Library,BookWorkspace,CreativeBox,TrashPage}.tsx`, `pages/book/*`, `features/*`, `lib/{http,studio,types}.ts`, `scripts/e2e/writing-flow.mjs`.
**Verified in a real browser (local, throwaway author, since deleted):** sign-in gate, book and chapters created through the UI, typed, network cut and restored (words reached the server), Finish moved to chapter 2 with chapter 1 marked finished (13 words), History listed the finish copy, Preview at phone width with no sideways scroll, Library at tablet width in light theme. The same flow passes headless in Chrome (8 steps).
**Bugs found while verifying:** (1) the word-count selector crashed the editor when Tiptap ran it during teardown (fixed: guarded read); (2) a stale "signed out" answer would have bounced the author back to sign-in after signing in (fixed: cleared on success); (3) page-count grammar; tabs clipped on a phone (now scroll).
**Not done / not verified:** drag to reorder; inline images with captions; bubble menu, focus and typewriter modes; cover upload against real Cloudinary (no keys; the 503 path is tested); the Neon database has NOT had migrations 0001 or 0002 applied (needs the author's go-ahead), so the deployed studio cannot yet store anything; light theme and 768 not viewed on every screen; the conflict backups kept on the device have no browser yet; Poems screens are Phase 4.
**Next steps:** author approves migrating Neon and sets the Vercel secrets; then Phase 4 (poems, genres, backgrounds).

### 2026-12-17 — Neon migrated

Migrations 0001 and 0002 applied to the Neon database (with the author's approval). It now has user, session, account, verification, likes, revisions and notes beside the Phase 0 tables. Still needed from the author for the deployed studio: `BETTER_AUTH_SECRET` (and the Cloudinary values) on Vercel, then run the seed with their own password. The Neon password was shown in chat earlier and should be rotated.

### 2026-12-17 — Phase 4: Poetry Studio, cursor swirl, gentler magnet

**What was done:** Poems gallery (postcards showing each poem's look, genre pills with tap pill glide, genre ribbons, liquid-heart favourites, new poem in the chosen genre); poem editor (title, 8 genres, textarea that keeps every line and stanza, word count, never-lose-a-word saving, conflict banner); aesthetics panel (4 built-in backgrounds, picture upload with blur and focal point, overlay wash, 5 layouts, 5 ornaments, 4 fonts, alignment, drop cap) with a live preview and a contrast guard that offers a one-click fix; Creative Box "Make a poem" and search now open the poem. Cursor swirl across the app. Magnetic button pull reduced and capped.
**How it was done:** contrast and aesthetic logic first as pure, tested functions, then the renderer, gallery and editor, then screenshots in real Chrome in light, lamplight and phone widths.
**Where (files/components):** `apps/web/src/features/poetry/*`, `pages/{Poems,PoemEditor}.tsx`, `editor/{remote,syncEngine,draftStore}.ts` (extra fields, poems path), `features/upload.ts`, `packages/ui/src/motion/{CursorSwirl,Magnetic}.tsx`.
**Verified:** web tests 148 (ui 124 after the swirl and magnet tests); `pnpm e2e` now 9 steps including a gothic poem whose genre, stanza breaks and night-sky look reach the server; screenshots of the gallery at laptop width in light and lamplight, the editor at laptop and phone widths.
**Bugs found while verifying:** the reading font class was parsed by Tailwind as a weight, so poem text, notes and preview showed in the UI sans (fixed in all three, with the family-name form); night-sky postcards vanished into the dark page (now ringed).
**Not done / not verified:** the swirl's feel could not be captured in a still, so it is judged by measurement (about 860 painted pixels at peak), please try it by hand; image export of a poem (stretch goal); the Polaroid layout shows only the first stanza; poem revision history UI; a poem picture upload against real Cloudinary; public poem pages are Phase 5; bundle size of the poetry chunk not measured.
**Next steps:** Phase 5, publishing, public catalogue, the Reading Room and public poem pages.

### 2026-12-18 — Phase 5: publishing and the Reading Room

**What was done:** Publish tab on each book (hold to publish or take down, per-chapter publish), publish toggle in the poem editor; public Reading Room at `/read` (novels shelf, poems by mood, search expand); book page (cover, blurb, chapters, continue reading, share, heart); reader with Paper/Sepia/Night, four text sizes, remembered place, previous and next; public poem page in its own look with heart and share. Server-filled share meta, JSON-LD and sitemap.
**Where:** `apps/web/src/read/*`, `pages/book/BookPublish.tsx`, `features/RichText.tsx`, `lib/public.ts`, `apps/api/src/{share.ts,routes/share.ts,vercel.ts}`, `vercel.json`, `packages/ui/src/tokens.css` (data-scope).
**Verified:** API 66 tests (share meta escaping, draft not leaked, sitemap); web tests for the renderer, preferences, catalogue, book, reader, hearts; real Chrome: held publish of a book and a poem, then an anonymous visitor read both and hearted the poem; share meta confirmed from the API.
**Not done / not verified:** share cards in the three online debuggers and Lighthouse need the live domain (and Vercel Authentication switched off); a sitemap line in robots.txt needs the final domain; the sepia reader tint stops at the page column instead of the full width; held-button styling still uses the danger red; per-poem share images; reader accounts and billing (Phase 7).

### 2026-12-18 — Phase 6: hardening

**What was done:** bundle budgets enforced in CI (entry script 248 to 186 KB gzip by loading each area on demand); axe accessibility tests on seven routes; weekly encrypted backup workflow and backup/restore scripts with a rehearsed restore; daily health cron; `docs/AUTHOR_GUIDE.md`.
**Verified:** web 170 tests (7 new axe), budgets pass, restore rehearsal passed locally against a scratch database.
**Not done:** Sentry (needs the author's account); the guide has no screenshots yet; Lighthouse and the three share debuggers need the live domain; a real-browser contrast pass; backup workflow untested on GitHub until the two secrets exist; the Opus security review of Phase 2 and the SENTINEL pass are still open.

### 2026-12-18 — Phase 7: readers, billing core, sample library, reader front page

**What was done:** reader accounts with registration, kept apart from the author by role; the front page is now a reader's front page and the studio opens on a writer's desk; the build tracker moved to `/studio/progress` and was rewritten (8 phases, what is now, what is left, who must do it); search gets an X, Escape and tap-away to close, and a visible labelled Search button on phones (no longer in More); a touch ink bloom as the phone's form of the cursor swirl; prices, free preview chapters and a mobile money paywall on a provider-agnostic billing core with a simulated provider; six sample novels and eight sample poems with photo covers, loaded with `seed:demo`.
**Where (files/components):** `packages/db/src/schema.ts` and migration `0003_accounts_and_billing.sql`; `apps/api/src/{auth.ts,seed.ts,seed-demo.ts,demo/*,billing/*,routes/{account,public,studio,library}.ts}`; `packages/shared/src/phone.ts`; `apps/web/src/{App.tsx,lib/session.ts,features/{RequireAuthor,Cover}.tsx,pages/{SignIn,StudioHome,StudioProgress}.tsx,read/{Home,PublicLayout,Paywall,ReadBook,ReadChapter,Read}.tsx,shell/*,data/roadmap.ts,components/RoadmapCard.tsx}`; `packages/ui/src/motion/{SearchExpand,CursorSwirl,PillTabs}.tsx`.
**Verified:** API 82 tests (paywall, checkout, settle once, forged callback, reader refused by the studio, samples load and are removed alone); web 180+ tests; ui and shared suites; lint, format, typecheck, build and bundle budgets (entry 181.7 KB). In the browser at 1280, 768 and 390, light and dark: front page, book page, the paywall flow end to end with the simulated provider (register, pay, chapter opens), poem page, chapter reader in Paper and Night, search open and close on a phone, writer's desk and progress page.
**Bugs found while verifying:** poem cards pushed their titles out of narrow frames (show the opening lines only, ribbon moved below); "All moods" wrapped on tablet; a reader saw the studio sidebar around the "this room is the writer's" note (guard moved outside the shell); a long title was cut off on the desk; the entry script went over budget.
**Not done / not verified:** the live payment aggregator (the author chooses one); migration 0003 is applied locally only, not on Neon (needs the author's approval); the ink bloom was checked by tests, not by a finger on a real phone; the sample library is local only.
**Next steps:** the immersive full-screen reader with page flips (asked for next); then the aggregator adapter once chosen.

### 2026-12-18 — Book view: full-screen pages that turn

**What was done:** a full-screen book view for every chapter, with a 3D page turn forward and back, a two-page spread on laptops and a single page on phones, swipe and edge taps on touch, arrow keys and Page Up/Down/Space/Home/End on keyboards, full screen, fading controls (page colour, text size, page number and progress), an exit button and Escape, chapters joined end to end, and the reader's place kept. Opened from the book page and the ordinary reader ("Book view").
**Where:** `apps/web/src/read/{BookView.tsx,pages.ts}`, route in `App.tsx`, links in `ReadBook.tsx` and `ReadChapter.tsx`.
**Verified:** 8 unit tests for the page arithmetic and gestures, 8 component tests (keys, swipes both ways, an up-and-down swipe ignored, Escape and X, locked chapter, entry link); full web suite; lint, typecheck, build, budgets (entry 181.8 KB, the view loads on demand). In the browser: laptop spread with a turn caught mid-air, chapter-to-chapter turns, the end-of-chapter page; phone in Night with touch swipes both ways and the place kept across a reload.
**Bugs found while verifying:** see C-008 (page count not run; place drifting).
**Not done / not verified:** not tried with a real finger on a real phone (touch was simulated with pointer events); poems open in their own page, not the book view; the turn does not follow the finger as it drags (it turns once the swipe ends).

### 2026-12-18 — Flutterwave, account page, security, going live

**What was done:** Flutterwave adapter (tested with a fake Flutterwave); `/account` page; `PATCH /account/me`; input cleaning; rate limits, session and header hardening; `seed:reader` script; live Neon migration and seeding; Vercel deploy.
**Not done:** real payments (need the Flutterwave keys and webhook hash); the sample covers still hotlink Unsplash.

### 2026-12-18 — Hold fix, search panel, design rules, phone tab bar

**Done:** the changes in D-023. **Verified:** component tests (hold, search, crossfade), shell tests, lint, typecheck; phone and laptop checked in the browser (search sheet and dock search, new tab bar).
**Not verified:** the rubber-band pull and the long-press behaviour on a real phone (simulated only); the live site picks the changes up on deploy.

### 2026-12-18 — Corner peel, and chapter change prototypes

**Done:** the corner peel in the book view (D-024), with dragging; a prototype page of four chapter changes, each played together with the peel (kept local, not in the repository).
**Where:** `apps/web/src/read/{peel.ts,BookView.tsx,pages.ts}`.
**Verified:** unit tests for the fold and the drag; browser checks at phone, tablet and laptop widths in Paper, Sepia and Night, with touch events, a mouse drag, keys and reduced motion; frame timing against the previous turn with the processor slowed four times (about the same).
**Not verified:** a real finger on a real phone. **Next:** the author picks the chapter change.

### 2026-12-18 — Title card between chapters

**Done:** the change of chapter in the book view (D-025). **Where:** `apps/web/src/read/{TitleCard.tsx,BookView.tsx}`, `lib/public.ts`.
**Verified:** component tests (the card names the chapter, leaves, and is skipped for a locked one); in the browser, both directions on laptop in Paper and phone in Night, a chapter delayed 3.5 seconds, cutting the rest short, reduced motion.
**Not verified:** a real phone.

### 2026-12-18 — Trimmed for handover

**Done:** the live database now holds two novels (The Lighthouse Keeper's Daughter, Rain Over Kampala) and two poems (The Sky Over My Mother's House, The Chapel Path); the rest and seven empty test poems were deleted. Added `pnpm --filter @ptp/api handover` and `docs/HANDOVER.md`.
**Not verified:** the handover script has not been run against a real second account.

### 2026-12-21 — Share cards

**Done:** the share window for novels and poems (D-026), from a prototype of three backgrounds; the author picked all three with Paper first. **Where:** `apps/web/src/share/`, `read/ReadBook.tsx`, `read/ReadPoem.tsx`, author name in `apps/api/src/routes/public.ts`.
**Verified:** unit tests for the colours, wrapping, poem lines, share text and items; component tests for the background choice, sharing with a picture, the fallback and a failed drawing; API test for the author name. In headless Chrome: the window on laptop (light), phone (dark) and tablet, and the drawn card in all three backgrounds for a novel and two poems.
**Not verified:** sharing into a real app (WhatsApp, Instagram) from a real phone.

### 2026-12-31 — Cover uploads work

**Done:** pictures stored in the database (D-027, C-009); a cover saves as soon as it is added; the picture picker no longer squeezes its text in a narrow column; the handover script moves pictures too. **Where:** `apps/api/src/routes/pictures.ts`, `apps/web/src/features/{upload.ts,PicturePicker.tsx}`, `pages/book/BookSettings.tsx`, migration `0004_pictures`.
**Verified:** API and screen tests; in Chrome with the real _Defect_ cover and a 7 MB PNG, at phone, tablet and laptop widths.
The handover script was run on a scratch database and keeps the pictures.
**Not verified:** dark mode of this screen.

### 2026-12-31 — Security gaps closed

**What was done:** attacked a test copy of the API, then closed the four gaps it showed (C-010), with tests in `apps/api/src/hardening.test.ts`.
**Still open:** backup secrets, a stronger author password, a new database password, and the choice of an email service for "forgot password". Search and like limits are still counted per server copy. No independent penetration test has been done.
