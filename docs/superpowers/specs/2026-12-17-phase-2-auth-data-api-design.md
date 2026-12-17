# Phase 2 design: auth, data and API

Status: steps 2.1 to 2.8 built (see PROJECT_LOG); 2.9 (web wiring, CI against Neon branch) and 2.10 (Opus security review) remain.
Brief: `docs/MASTER_PROMPT.md` section 11, Phase 2. Existing schema: `packages/db/src/schema.ts` (Phase 0).

## Goal

The author can sign in, and the API can create, read, update, soft-delete, restore, finish and promote her work, with no word ever lost to a conflict or a dropped connection. The Reading Room can read published work anonymously. Search and cover uploads work.

## Decisions taken without the author (overrule any of them)

1. **Auth: Better Auth, email and password, one seeded author, sign-up disabled.** Sessions are first-party cookies, which fits the D-004 same-origin setup. The author's password is set by the author, never by me and never committed.
2. **Images: Cloudinary free, signed uploads** (brief default). The author or the developer must create the Cloudinary account and add three environment variables. Until then the upload endpoint returns a clear "not configured" error and typographic covers still work.
3. **Likes: anonymous, one per device**, as the brief recommends.
4. **Concurrency: optimistic.** Every update sends the `updatedAt` it last saw as `If-Match`; a mismatch returns 409 with the server copy. The editor (Phase 3) keeps the local copy and offers a merge, so a conflict never discards text.

## Build order, each step test-first

| Step | Deliverable                                                                                                                                                   | Done when                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 2.1  | Better Auth wiring, `user` and `session` tables, foreign keys from `author_id`, seed script reading `AUTHOR_EMAIL` and `AUTHOR_PASSWORD` from the environment | Sign-in works locally; wrong password and sign-up both refused; seed is idempotent |
| 2.2  | Auth middleware: studio routes require the author; public routes do not                                                                                       | Unauthenticated studio calls return 401 in tests                                   |
| 2.3  | CRUD for books, sections (chapters, prologue, epilogue), poems, ideas, notes; zod-openapi schemas shared through `@ptp/shared`                                | Each route has a happy-path and a validation test; OpenAPI validates               |
| 2.4  | Soft delete, restore, 30-day purge job, finish chapter (snapshot, mark finished, create next), promote idea to book or poem                                   | Transactions roll back on failure (tested)                                         |
| 2.5  | Optimistic concurrency on every update; revision snapshots on finish and every N saves                                                                        | A stale write gets 409 with the server copy; no write is silently lost             |
| 2.6  | Postgres search: `tsvector` plus `pg_trgm`, grouped results                                                                                                   | Query returns grouped novels, chapters, poems, ideas; drafts never appear publicly |
| 2.7  | Public read endpoints and anonymous likes                                                                                                                     | Only `published` and `public` content is returned; like is idempotent per device   |
| 2.8  | Cloudinary signed-upload endpoint                                                                                                                             | Signature test; rejects non-image and oversize requests                            |
| 2.9  | Wire the search shell to the API; CI runs API tests against a Neon branch                                                                                     | CI green                                                                           |
| 2.10 | Security review (OWASP pass, rate limits, cookie flags, authorisation per route)                                                                              | Findings fixed or recorded                                                         |

## Risks to check first (premortem)

- **Lost words:** the API alone cannot guarantee this. The rule "save locally first, then sync" belongs to the Phase 3 editor; Phase 2 only has to make sync safe (409 plus server copy, never overwrite).
- **Draft leakage:** every public query filters on status and visibility in one shared function, with a test that drafts and private items are absent.
- **Neon free limits:** connection counts under Vercel Functions; use the serverless driver and pooled URL.
- **Secrets:** the Neon password was shown in chat earlier; rotate it before real writing begins. Never write any credential into a file in the repo.

## What I need from the author before 2.1 and 2.8

- A password for the author account (entered by the author, not typed to me in chat).
- A Cloudinary account and its three values, or a decision to use Vercel Blob instead.
- Confirmation of the four decisions above.
