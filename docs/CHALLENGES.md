# Challenges

Format: **Problem** · Context · Solutions tried · Solution chosen · Status.

---

### C-001 · Reading the colour dictionary PDF (2026-12-17)

- **Problem:** the PDF is a compressed scan (JPEG 2000 colour layer + JBIG2 text mask). The PDF page renderer was missing (`pdftoppm`), and `pypdf` could not decode the JBIG2 masks.
- **Tried:** standard page rendering (failed: no poppler); extracting the largest image per page (gave the masked foreground layer, unusable).
- **Chosen:** extracted only the low-resolution JPEG 2000 background layer per page (it holds the flat colour swatches), built contact sheets of all 356 pages, read colour names and CMYK values from the OCR text layer, and white-balanced sampled swatches against the scanned paper colour.
- **Status:** resolved. Re-verified in OKLCH in Phase 1a: `palette.ts` holds the values and `palette.test.ts` checks contrast and token sync.

### C-002 · Palette contrast gaps found in OKLCH (2026-12-17)

- **Problem:** measured in OKLCH, three text pairs fell below WCAG AA (4.5:1): muted sepia on the sidebar wash (3.99), ink on blush in Lamplight (ink turns light there), and the danger red on dark surfaces.
- **Tried:** keeping the plate values and limiting where muted text appears (fragile, easy to break later).
- **Chosen:** darken `--sepia-muted` to `oklch(51.4% 0.062 66)` (4.61), add `--on-blush` fixed at the light ink value, and give Lamplight its own `--danger` (`oklch(70.5% 0.171 22.5)`, 5.5 or more). A test now fails if any text pair drops below 4.5 in either theme.
- **Status:** resolved.

### C-003 · `import.meta.url` under jsdom (2026-12-17)

- **Problem:** the token sync test reads `tokens.css` from disk, but under the jsdom test environment `import.meta.url` is not a `file:` URL, so `fileURLToPath` threw.
- **Chosen:** run that one test file in the Node environment (`// @vitest-environment node`); it needs no DOM.
- **Status:** resolved.

### C-004 · Vite served two copies of React after adding Tiptap (2026-12-17)

- **Symptom:** the chapter page hung on "Opening the page…"; console showed "Outdated Optimize Dep" and "Cannot read properties of null (reading 'useRef')".
- **Cause:** installing new dependencies while the dev server ran made Vite re-optimise mid-session, leaving the browser with a stale React.
- **Fix:** restart the web dev server after adding dependencies. No code change needed.

### C-005 · A file lost while moving it between packages (2026-12-18)

- **Problem:** moving the Uganda phone helpers from the API to the shared package with `git mv` failed (the file was new and untracked), and the next step overwrote it with a one-line re-export.
- **Chosen:** rewrote the helpers in `packages/shared` from the tests, which had been moved first and all pass. Lesson: copy, test, then delete; never overwrite before the copy is confirmed.
- **Status:** resolved.

### C-006 · The Vercel connector could not read the team's projects (2026-12-18)

- **Problem:** the connector listed no projects and refused the team's project with 403 (its team scope needs authorising again).
- **Chosen:** checked the deployment from outside instead: every route redirects to Vercel's sign-in (Vercel Authentication is on), and the GitHub status for the commit is green.
- **Status:** open until the author re-authorises the connector or switches off Vercel Authentication.

### C-007 · The start-up script grew past its budget (2026-12-18)

- **Problem:** the new sign-in, writer's desk and progress pages were imported eagerly, and the entry script reached 219.7 KB of its 190 KB budget.
- **Chosen:** load those pages on demand like the rest; the entry went back to 181.7 KB.
- **Status:** resolved.

### C-008 · The book view forgot or drifted the reader's place (2026-12-18)

- **Problem:** (1) the page count never ran when the chapter arrived before the book details, because the measuring element did not exist yet and the effect did not run again; (2) re-counting after fonts loaded saved a rounded position, creeping the place to the end.
- **Chosen:** hold the measuring element in state (a callback ref) so its arrival triggers the count, and update the saved fraction only on the reader's own turns. Both were found by reloading mid-chapter in the browser.
- **Status:** resolved.

### C-009 · Adding a cover failed on the live site (2026-12-31)

- **Problem:** uploads needed Cloudinary keys that were never set on Vercel, so every picture was refused. A second trap: a chosen cover was only kept after pressing _Save details_ elsewhere on the page.
- **Chosen:** store pictures with the site (D-027) and save the cover the moment it is added.
- **Status:** resolved.

### C-010 · Gaps found by attacking a test copy (2026-12-31)

- **Problem:** (1) a null character in pasted text stopped a chapter from saving; (2) sign-in attempts were counted in each server copy's own memory; (3) covers and poem looks accepted any data; (4) the weekly backup job reported success while making no backup, because its secrets were never set.
- **Chosen:** clean every request's text before it is checked; count attempts in the database (`rate_limit`, migration 0005); accept only known look settings and picture addresses (`routes/looks.ts`); fail the backup job when it cannot make a backup.
- **Status:** code resolved. The backup still needs `DATABASE_URL` and `BACKUP_PASSPHRASE` as repository secrets.
