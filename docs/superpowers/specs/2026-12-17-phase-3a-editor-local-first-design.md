# Phase 3a design: the editor and local-first saving

Phase 3 (writing studio) is split, as Phase 1 was, because each part ships something usable:

| Part               | Delivers                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **3a (this spec)** | Tiptap manuscript editor, local-first autosave, sync with conflict handling, save status, a Write page for one chapter |
| 3b                 | Library shelf, book workspace (Binder, synopsis, Finish and next chapter, reorder), sign-in guard on studio routes     |
| 3c                 | Outline corkboard, Story Notes, Preview, Creative Box, Trash screen, revisions browser, command palette                |

Decisions here follow `docs/MASTER_PROMPT.md` (Tiptap v3, Dexie, never lose a word); the author's earlier consent covers proceeding without a review gate.

## Goal

The author types in a chapter and nothing she types is ever lost: not on a dropped connection, a closed tab, a crash, or a save conflict.

## Design

**Order of safety.** Every change is written to IndexedDB (Dexie) within 500 ms of the last keystroke, marked dirty, and only then sent to the server within 2 s. The server copy is never trusted over a dirty local copy.

**Parts, each testable alone**

- `draftStore`: a Dexie table `drafts`, one row per chapter: `{ id, content, contentText, title, baseVersion, dirty, localUpdatedAt }`.
- `syncEngine`: pure logic with injected store, API and clock. Writes locally, then PATCHes with `baseVersion`.
  - 200: store the new version; clear `dirty` only if nothing newer was typed meanwhile.
  - 409: keep the local copy, keep `dirty`, expose the server copy as a conflict. Never overwrite either side automatically.
  - Network error or 5xx: stay dirty, retry with backoff (2 s, 4 s, 8 s, up to 30 s) and immediately when the browser comes back online.
  - 401: stay dirty and report "sign in to sync"; the local copy is untouched.
- `ManuscriptEditor`: Tiptap with headings, bold, italic, underline, strike, links, quotes, lists, alignment, highlight, scene break, undo and redo, word and character count. Literata on a white page at a 66-character measure. Loaded lazily.
- `WritePage` (`/studio/chapters/:id`): opens the local draft first (instant), then reconciles with the server. Title-bar style status: Saved, Saving, Offline (kept on this device), Edited elsewhere, Sign in to sync.
- **Conflict banner:** two explicit buttons, "Keep my version" (re-saves mine on top of the server's version) and "Use the other version" (the local copy is first kept as a backup in IndexedDB on this device, so even that choice loses nothing).

**Out of scope for 3a:** inline images with captions (needs the cover and upload work in 3b), bubble and floating menus, typewriter and focus modes, service-worker offline shell, Playwright (not yet set up; the offline guarantee is proved by engine tests and a manual browser check, and the Playwright flow is added in 3b).

## Done when

- Engine tests prove: no loss on network failure, on 409, on tab close before sync, and on out-of-order typing during a sync.
- The editor renders, formats and reports counts; the Write page shows each status.
- Checked in a real browser at 390, 768 and 1280, with the network cut mid-sentence.
