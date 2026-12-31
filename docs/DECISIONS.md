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

- **Why:** Hono runs unchanged on Node locally and on Vercel Functions.
- **Rejected:** Express (no first-class typed RPC/OpenAPI), Next.js API routes (would tie the API to the web framework).

### D-005 · Web calls the API through same-origin `/api` — accepted (2026-12-17)

- Locally: Vite proxies `/api` → `http://localhost:7801`. In production: the API is a Vercel Function on the same domain.
- **Why:** first-party cookies for auth, no CORS, no third-party-cookie breakage on Safari.

### D-006 · Open decisions from the brief (Section 12), defaulted — provisional (2026-12-17)

| #   | Question                           | Provisional default                                               | Needed by      |
| --- | ---------------------------------- | ----------------------------------------------------------------- | -------------- |
| 1   | Image host                         | Cloudinary free tier                                              | Phase 2        |
| 2   | API cold starts                    | Moot: API is on Vercel Functions (D-007); keep local-first saving | Phase 0 deploy |
| 3   | Lamplight dark theme in v1         | Yes                                                               | Phase 1        |
| 4   | Likes                              | Anonymous per device in v1                                        | Phase 5        |
| 5   | Author pen name and bio            | Placeholder "The Author"                                          | Phase 5        |
| 6   | Tagline, share copy, custom domain | Brief's draft copy; `*.vercel.app`                                | Phase 5        |
| 7   | Palette sign-off, blush accent     | "Ink, Sepia & Paper" with blush                                   | Phase 1        |

### D-007 · Backend on Vercel Functions, Render dropped — accepted (2026-12-17)

- **Why:** Render was not usable for the author, and Vercel Functions do not sleep after 15 idle minutes, so the first request of a writing session is not a long wait. One platform for web and API, same origin, one deploy.
- **How:** `createApp()` is unchanged. `apps/api/src/vercel.ts` exports its fetch handler and tsup bundles it to `apps/api/dist/vercel.js`, re-exported by a committed `api/index.js`. `vercel.json` rewrites `/api/*` to that function and everything else to the SPA. The database client uses one connection per function instance through Neon's pooled endpoint (`prepare: false`).
- **Rejected:** Render (unavailable to the user); Next.js API routes (couples the API to the web framework).
- **Consequence:** Vercel Hobby limits apply (function duration Vercel default). Long jobs such as exports and backups belong in GitHub Actions, not in the API.

### D-008 · Interactive API docs are a themed Swagger UI at `/api/docs` — accepted (2026-12-17)

- OpenAPI 3.1 is generated from the Zod route definitions (`@hono/zod-openapi`) and served at `/api/openapi.json`. The page is a small themed shell (project name, nib mark, Fraunces and Figtree, Ink, Sepia and Paper colours) over Swagger UI 5.36.0 from a CDN. Served by the same API: port 7801 locally, the Vercel domain in production.
- **Rejected:** a separately hosted docs site (extra deploy); Scalar or Redoc (the author asked for Swagger).

### D-009 · No fake window chrome; shortcuts never override the essentials — accepted (2026-12-17)

- The app keeps the Mac-like feel (rounded surfaces, sidebar, springs, spacing) but has no title bar or traffic-light buttons: it runs in a Windows browser, where they would do nothing.
- Shortcuts use `mod` (Ctrl on Windows, Command on Mac). Copy, cut, paste, select all, undo, redo, find, print and the tab and window keys are protected in code (`apps/web/src/lib/shortcuts.ts`): registering one throws, and the engine never calls `preventDefault` on them. App shortcuts do not fire while typing unless they opt in and carry `mod`.
- Wired now: `?` and `mod+/` (help sheet), `mod+.` (Paper or Lamplight), `mod+\` (sidebar). Listed as coming soon: `mod+k` search, `alt+n` new, `mod+s` save now, `mod+enter` next chapter. Avoided because the browser owns them: `mod+shift+i`, `mod+n`, `mod+t`, `mod+w`.

### D-010 · Palette signed off, with blush — accepted (2026-12-17)

- The author approved "Ink, Sepia & Paper" with the blush accent kept to 2 % of a screen at most (heart, small highlights). Settles D-006 item 7.
- Contrast checked: every main text pair passes AA in both themes, except `--sepia-muted` on `--sepia-wash` (3.99:1). Phase 1a darkens `--sepia-muted` until it passes.

### D-011 · Shell is sidebar and dock; Phase 1 split in three — accepted (2026-12-17)

- Shell option B: sidebar for sections plus a floating dock for quick actions on tablet and laptop; bottom tab bar on phones. Chosen over sidebar and top bar (A) and dock only (C) for the library feel and Mac-like quick actions.
- Phase 1 is delivered as 1a (foundations and shell), 1b (Motion Lab) and 1c (brand and landing), each with its own spec, plan and review.

### D-012 · Motion Lab lives in packages/ui on Storybook 11 — accepted (2026-12-17)

- The 10 signature animations are components in `packages/ui/src/motion/` (exported as `@ptp/ui/motion`), with Storybook running inside `packages/ui` on port 7806. No separate app.
- Storybook 11, not the brief's 8: version 8 does not support this repo's Vite 8.
- `@radix-ui/react-dropdown-menu` backs OriginMenu. dnd-kit waits for the shelf; `useVelocityTilt` is a plain hook until then.
- Reduced motion and coarse-pointer preferences are read through `MotionPrefsProvider` (system setting by default), so Storybook and tests can force them.
- Three components are live in the shell now: SquashToggle (theme), GlidePill (phone tab bar) and SearchExpand (dock, Ctrl or Cmd+K; empty until real search exists).
- The web app's Tailwind scans `packages/ui/src` through an `@source` line, otherwise classes used only in the package are never generated.

### D-013 · Landing at `/`, studio at `/studio`; brand images built by script — accepted (2026-12-17)

- The public landing page is `/`. The studio progress page moved to `/studio`; the section pages stay at `/library`, `/poems`, `/ideas` and `/reading-room` for now (the brief's `/studio/...` and `/read/...` layout arrives with the features).
- Studio pages set `noindex, nofollow` and are disallowed in `robots.txt`.
- Favicons, app icons and the 1200x630 and 1200x1200 share cards are rendered by `pnpm brand` (`scripts/brand/build.mjs`) from the palette, using the installed Chrome or Edge through `playwright-core` (no browser download). Output is committed to `apps/web/public`.
- Share-card URLs are absolute. The build fills `__SITE_URL__` from `SITE_URL`, else Vercel's production host, else localhost. `og:url` and a canonical link wait for a real domain.

### D-014 · Phase 2 API choices — accepted as defaults while the author is away (2026-12-17)

- **Auth:** Better Auth, email and password, sign-up disabled on the live API; the author account is created by `pnpm --filter @ptp/api seed` from `AUTHOR_EMAIL` and `AUTHOR_PASSWORD` in the environment. If `BETTER_AUTH_SECRET` is missing in production, studio routes answer 503 instead of starting insecurely.
- **Author ids are text** (Better Auth's user id), with foreign keys from every content table.
- **Concurrency:** chapters and poems carry an integer `version`; a save sends the version it read and a mismatch returns 409 with the current copy. Books and ideas are last-write-wins (metadata only). This replaced the spec's `If-Match` idea because the schema already had `version`.
- **Routes are declared once** with `endpoint()` (`apps/api/src/routes/common.ts`): the same zod schemas validate input and generate the OpenAPI docs.
- **Search:** `ilike` on titles plus Postgres full-text on text, no indexes yet (one author's volume). Add GIN and trigram indexes when a work count makes it slow.
- **Likes:** a random httpOnly cookie, stored only as a salted SHA-256 hash; one per device.
- **Rejected for now:** Story Notes table (arrives with the Phase 3 workspace); promoting an idea to a book puts its text in the blurb until then.
- **Tests run against a real Postgres** (`pentopaper_test`; Docker locally, a service container on CI), not mocks.

### D-015 · Phase 3 split in 3a, 3b, 3c; editor lives in the web app — accepted (2026-12-17)

- 3a editor and local-first saving; 3b library shelf and book workspace; 3c outline, notes, preview, Creative Box, trash screen, command palette. Spec: `docs/superpowers/specs/2026-12-17-phase-3a-editor-local-first-design.md`.
- Editor code is in `apps/web/src/editor/`, not a separate `packages/editor` yet (the brief's layout). One consumer, so a package would only add build wiring; move it when the poem editor needs to share extensions.
- **Order of safety:** edit goes to IndexedDB (Dexie) first, then the server. A dirty local copy always wins over the server copy on open. A 409 never auto-resolves: the author picks "Keep my version" (re-saves on the server's version) or "Use the other version" (her text is kept as a local backup first).
- **The sync engine takes its store and remote as arguments** and is tested against an in-memory store, because fake timers freeze fake-indexeddb; the Dexie store has its own test file.
- Backups of discarded versions live on the device only for now; showing them in a revisions browser is 3c.
- Tiptap v3, loaded lazily. Scene break is a horizontal rule drawn as three asterisks. Word counts come from the editor text, not the CharacterCount extension (which reported 0 until the first edit).

### D-016 · Story Notes as a table; reorder by buttons; Playwright through installed Chrome — accepted (2026-12-17)

- **Notes** are their own table (`notes`, unique on book and kind) with the five kinds fixed in `@ptp/shared`. A JSON column on books was rejected: separate rows mean one note saving never overwrites another.
- **Reorder** uses up and down buttons, not drag. They work by keyboard and screen reader and cannot mis-drop; drag can be layered on later.
- **End-to-end test** (`pnpm e2e`) drives the Chrome or Edge already on the machine through `playwright-core`, as the brand script does, so nothing is downloaded. It needs the dev servers and a local seeded author, so it is not in CI; CI keeps lint, typecheck, unit tests and build.
- **Studio gate** lives in the router (`RequireAuthor`), checking `/api/studio/me` once a minute; pages still handle a 401 themselves, so a session expiring mid-write keeps the words and says "Sign in to sync".
- The studio progress page (`/studio`) stays open to visitors; it shows only the roadmap.

### D-017 · Poetry Studio: plain-text poems, aesthetics as one JSON look, contrast guard — accepted (2026-12-17)

- **Poems are plain text in a textarea**, not Tiptap. Every line break and stanza (blank line) is kept exactly, there is no formatting to lose, and the page stays light. Content is stored as `{ text }` plus `contentText`; stanzas are split on blank lines.
- **Same never-lose-a-word engine as chapters.** The sync engine and remote take an `extra` bag (genre and look) and a path (`sections` or `poems`), so a poem's text, genre and look save together under one version and cannot collide with each other.
- **The look is one validated JSON object** (`aesthetic`): background (preset or picture, blur, focal point), overlay, ornament, layout, font, alignment, drop cap. `normaliseAesthetic` fills gaps and drops anything unknown or unsafe (only https pictures), so old or hand-edited data cannot break a page.
- **Contrast guard.** The text colour (ink or lamplight) is chosen for the poem; a warning appears only when neither reaches 4.5 to 1 against the background after the overlay. It offers the lightest overlay that fixes it. A picture is measured to its average colour in the browser; if that fails it is judged as mid grey, the hardest case.
- Genre ribbon colours come from the brief's table and are used only on small chips.
- Fonts added for poems only: Cormorant Garamond and Caveat (Fontsource, self-hosted), loaded with the poetry pages.
- **Magnetic button softened** at the author's request: pull 0.35 to 0.2, reach 80 to 60 px, never more than 9 px, and the snappy spring.
- **Cursor swirl:** a faint canvas of tiny sepia motes (rare blush fleck) that spiral out and fade in under a second, at most 36 at once, none over inputs and the editor, none on touch or with reduced motion; colours are read from the theme tokens so it follows light and lamplight.

### D-018 · Publishing and the Reading Room — accepted (2026-12-18)

- **Public routes follow the brief:** `/read`, `/read/n/:slug`, `/read/n/:slug/:chapterId`, `/read/p/:slug`. The old `/reading-room` redirects to `/read`. The public pages have their own light frame, not the studio shell.
- **Publishing is explicit and held.** A book is live when status is published and visibility is public; chapters are published one by one (finished chapters stay private until chosen). Taking a book down sets it to Revising and private. A poem's publish state travels with its text and look through the same never-lose-a-word save, so it cannot collide with typing.
- **Share cards without a server renderer.** The host sends `/read/*` and `/sitemap.xml` to the one API function, which reads the built `index.html` and swaps in the page's own title, description, canonical link, Open Graph and Twitter tags and JSON-LD, all escaped. A draft or missing page answers 404 but still serves the app and leaks nothing. The built `index.html` is bundled into the function with `includeFiles`.
- **Per-work images:** a novel with a picture cover uses it; everything else uses the default card. A generated card per poem is left for later.
- **Reader themes with no new colours.** Paper, Sepia and Night reuse the tokens. A `data-scope` attribute lets one region wear light or Lamplight inside a page of the other theme. Text size has four steps and the line stays near 66 characters. Progress is kept on the device.
- **Chapters are drawn from their stored document by a small renderer** that knows only the editor's own node types and allows only http, https and mail links.
- **One heart per device,** shown at once and put back if the server refuses.

### D-019 · Hardening (Phase 6) — accepted (2026-12-18)

- **Budgets in CI.** `scripts/check-budgets.mjs` fails the build above 190 KB (gzip) for the first script, 150 KB for the largest lazy script (the editor) and 40 KB of styles. Every area (studio, reader, poems) now loads on demand; the entry fell from 248 KB to 186 KB.
- **Accessibility tests.** axe-core runs on the landing, sign-in, Reading Room, book, reader, poem and not-found pages and fails on any serious or critical issue. Colour contrast cannot be computed in jsdom, so it stays covered by the token contrast tests and by a real-browser pass.
- **Backups.** Weekly encrypted dump (AES-256, symmetric passphrase) kept as a private 30-day workflow artifact; stops politely if the two secrets are not set. Restore rehearsed locally: encrypted, restored into an empty database, the book came back, a wrong passphrase fails.
- **Health cron.** A daily `/api/health` call from Vercel (the free plan allows daily).
- **Not added: Sentry.** It needs an account and a DSN, which is the author's call. Until then errors go to the function logs.

### D-020 · Readers, billing and the front page (Phase 7) — accepted (2026-12-18)

- **Two kinds of account.** `user.role` is `reader` (the default) or `author`. Anyone may register, and registration always makes a reader: the role cannot be sent by the browser (`input: false`) and is set to author only by the seed script. The studio API refuses any account that is not the author (403), and the web app's guard sits outside the studio shell, so a reader never sees the studio's sidebar.
- **The front page is for readers.** `/` is a reading front page (featured novel, continue reading, new on the shelf, rows by genre, poems by mood). The writer's desk is `/studio`; the build tracker moved to `/studio/progress`. Each is linked from the other.
- **Billing is provider-agnostic.** A `PaymentProvider` interface (`collect`, `status`, `readCallback`) sits behind one checkout, a polled status endpoint and a callback that is verified with the provider before it is believed. Payments settle once, in a transaction, and refuse an amount that does not match. Only a `simulated` provider exists so far (it moves no money and is refused in production); the live aggregator is the author's choice and will be one new adapter.
- **Prices in whole shillings.** UGX has no minor unit, so `priceCents` holds shillings, UGX 500 to 5,000,000. Chapters marked free stay open; the rest answer 402 until the reader owns the book. With billing switched off every book reads free.
- **Sample library.** Six short novels and eight poems, written for this site, with covers hotlinked from Unsplash (free licence, no attribution required) rather than stored. They are seeded on demand and tagged `example`, so they can be taken away in one command.
- **Touch gets an ink bloom, not a trail.** A finger has no hover, so the cursor swirl's phone form is a small ring of motes under a light tap. It never fires on a scroll, swipe or long press, and is off with reduced motion.
- **Search is always in sight on a phone.** The studio's phone top bar and the reader header carry a labelled Search button; an open search closes with its X, Escape or a tap elsewhere.

### D-021 · The book view — accepted (2026-12-18)

- **A separate place to read.** `/read/n/:slug/:chapterId/pages` fills the whole screen, outside the Reading Room's frame, and can enter the browser's full screen. The X button or Escape always leaves, back to the ordinary reader at the same chapter (and out of full screen).
- **Real pages from CSS columns.** The chapter flows into columns exactly one page wide; each page shows one column through a window, so pages are counted by the browser's own layout and stay right at every text size. Phones show one page; screens 900 px and wider show a two-page spread with a spine shadow.
- **The turn is planned from page numbers alone** (`read/pages.ts`, unit-tested) and drawn as a two-faced leaf in 3D: forward it lifts from the right and falls left over the spine, back it does the opposite. With reduced motion the page simply changes.
- **Inputs.** A finger swipes (sideways, at least 48 px, more across than down) or taps the outer third of a page; the arrow keys, Page Up, Page Down, Space, Home and End work on a keyboard. A mouse drag is left for selecting text. The controls fade after a few seconds and come back at a touch.
- **Chapters join up.** Turning past the last page opens the next chapter; turning back from the first opens the previous chapter at its last page. A locked chapter points to the unlock page instead.
- **The place is kept as a fraction** of the chapter, and only the reader's own turns move it, so re-counting pages (fonts arriving, rotating a phone) never drifts it.

### D-022 · Flutterwave, account page and hardening — accepted (2026-12-18)

- **Aggregator: Flutterwave** (MTN and Airtel Uganda). The adapter starts a charge with our payment id as the reference, and never believes a browser or a callback alone: it asks Flutterwave for the transaction by reference and checks the reference, status, currency and amount. Callbacks need the secret hash header. Live payments stay closed until `BILLING_ENABLED=true`, `BILLING_PROVIDER=flutterwave`, `FLUTTERWAVE_SECRET_KEY` and `FLUTTERWAVE_WEBHOOK_HASH` are set; the webhook address is `/api/billing/callback`.
- **Account page** (`/account`): change name, change password (signs other devices out). Email and role cannot be changed by any route; extra fields are refused, not ignored.
- **Input cleaning:** names lose control, invisible and direction-changing characters and angle brackets, collapse spaces and are length-capped, both at sign-up and on update. The screen also never renders anything as markup.
- **Hardening:** strict headers (HSTS, a content security policy that allows only our own scripts and the two image hosts, no framing, permissions policy), sign-in limited to 6 tries a minute, sign-up 10 an hour, password changes 5 per 10 minutes, passwords 10 to 128 characters, sessions 14 days and refreshed daily, httpOnly same-site cookies.
- **Known limit:** the sign-in limits are counted per server instance, so they slow guessing rather than stop a determined, distributed attack; a shared store would be the next step if the site grows.
- **Weak chosen password (accepted by the author):** the live author password `writer2026` is short and guessable. Recorded as the author's own decision; the account page lets her change it.

### D-023 · Touch-safe holds, roomier search, nine design rules — accepted (2026-12-18)

- **Hold to confirm** can no longer select its words, open a long-press menu or start a drag (no text selection, no touch callout, no drag, pointer captured so a small drift keeps the hold; moving 28 px off the button drops it). Finishing gives a pulse ring and a short buzz. Target is at least 44 px tall.
- **Search panel** scrolls inside a height limit, is wide and centred above the dock on laptops, sits in the page flow inside the phone sheet, shows a searching skeleton at once, and can be narrowed to Novels, Chapters or Poems with chips.
- **Design rules applied:** (1) pulse on confirm; (2) the search field grows out of its own button; (3) icons crossfade with a blur (tab bar, sidebar toggle); (4) the phone sheet is pulled from its handle with rubber-band resistance past the top; (5) masks reveal the search panel and the desk greeting; (6) the page behind a sheet or search dims and blurs first, then the panel arrives; (7) Fitts: full-width 56 px tabs, 44 px rows and buttons; (8) Hicks: four sections and More, and result chips instead of one long list; (9) Doherty: feedback inside 100 ms, a searching state before 400 ms, search waits 150 ms instead of 250.
- **Phone tab bar** is icon only: a soft pill glides behind the current tab, whose icon sits in a dark tile (drawn from the reference image). Each tab keeps its full name for screen readers and as a tooltip.

### D-024 · Corner peel for page turns — accepted (2026-12-18)

- **The author chose the corner peel** from four animated prototypes (soft curl, corner peel, slide away, ink soak). It replaces the stiff 3D leaf of D-021.
- **One sheet, one number.** The fold is worked out in `read/peel.ts` from how far the turn has gone (0 to 1). A turn back is the same turn in reverse, and a finger or mouse can drive it: the page follows the drag, finishes past a third of the way or on a flick, and otherwise falls back.
- **Drawn straight to the DOM**, not through React, because a chapter of text is too much to re-render on each frame. The flap's shadow is a fixed one cut off at the fold; a live drop-shadow filter cost too many frames.
- With reduced motion the page still simply changes.
- **Chapter changes:** decided in D-025.

### D-025 · Title card between chapters — accepted (2026-12-18)

- **The author chose the title card** from four prototypes played together with the corner peel. The pages slide off to show a sepia card naming the chapter; it rests for under a second and slides away in its turn. Turning back plays the same thing in reverse.
- **The card covers the wait.** The next chapter is fetched as the card arrives, and the card stays until its pages are laid out, so a slow connection shows a longer rest and never a blank page.
- **It can be cut short** by a second key press, tap or swipe.
- **No card** for a locked chapter, which opens straight on its unlock note, or with reduced motion.

### D-026 · Share cards with three backgrounds — accepted (2026-12-21)

- **Modelled on Spotify's story share.** Share on a novel or poem opens a window with the picture that will be shared: a 1080 by 1920 card with the cover (or, for a poem, its picture and opening lines), the title, the author and the site's name.
- **Three backgrounds, Paper first**, chosen by the author from a prototype: _Paper_ (sepia wash, white card), _Lamplight_ (the night theme) and _Cover glow_ (the picture's own colour fading to night). Cover glow is the one place a colour outside the tokens appears, as the poem pictures already do; its card never takes more than 30 % of that colour, so light text always reads (tested against a white picture).
- **Drawn on a canvas in the reader's browser**, so no server or new service is needed. A picture that does not allow drawing falls back to the book's cloth colour.
- **Picture and link travel together.** Where the browser can share files, both go in one share (the link is also in the text, since some apps drop the link field). Where it cannot, the picture is saved and the link copied. Copy link and Save stay available on their own.
- **The author's name** is now part of the public book and poem pages, for the card.

### D-027 · Uploaded pictures live in the site's own database — accepted (2026-12-31)

- **No outside account needed.** Covers and poem backgrounds go to a `pictures` table through `POST /api/studio/pictures` (author only) and are served from `/api/pictures/:id`. Cloudinary still takes over if its three keys are set.
- **Small on purpose.** The browser shrinks a picture to 1600 px and re-saves it as JPEG, which also removes hidden details such as where a photo was taken. At a few hundred kilobytes each, the free database holds over a thousand.
- **Safe to serve.** The type comes from the file's first bytes, never its name, so a page or script cannot be stored as a picture. Pictures are cached for a year, so the database is rarely asked twice.
- **Addresses have no site name in them**, so they survive a change of domain. Anyone holding a picture's unguessable address can open it, even while its book is private.
- **Known limit:** a replaced picture stays in the table; nothing clears it yet.
