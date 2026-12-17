# Phase 3b and 3c: library, book workspace, notes, preview (design)

Status: built 2026-12-17. Written alongside the build because the author asked for Phase 3 to be finished without stops.

## 3b: the shelf and the workspace

- **Studio gate.** `RequireAuthor` wraps every studio route. Signed out, the visitor goes to `/sign-in`; signing in clears the cached "signed out" answer so she is not bounced back.
- **Library** (`/library`): covers face out, five across on a laptop, two on a phone. Each shows title, chapter count and words. A book with no chosen cover gets one made from its title (same title, same cover), so nothing looks unfinished. Empty shelf has a friendly line. Skeletons while loading.
- **Book workspace** (`/library/:id`, tab in `?tab=`): header with cover, title, words, about-pages (words / 250), status. Tabs: Chapters, Outline, Notes, Preview, Settings.
- **Chapters (Binder):** ordered list, add chapter, prologue (once), epilogue (once); open, move up, move down, trash. Move buttons rather than drag so it works by keyboard and screen reader; the server renumbers chapters.
- **Finish and next chapter:** on the Write page. Pushes any unsent words first, refuses while there is a conflict or an unsaved state, then calls the server's all-or-nothing finish and opens the next chapter. After the epilogue it returns to the book.
- **Settings:** title, subtitle, genre, logline, blurb, status, cover cloth and ornament with live preview, cover picture upload (signed direct to Cloudinary; a plain message while it is not configured), hold-to-delete (to trash).
- **Sign-in guard, search navigation:** Ctrl+K results now open the book, chapter, poem list or idea.

## 3c: planning and recovery

- **Outline:** a card per chapter with a synopsis that autosaves.
- **Notes:** five fixed kinds (plot, summary, characters, world, research), one text each, autosave. New table `notes`, unique per book and kind; API returns all five, empty ones included.
- **Preview:** the book in pages of about 250 words, chapter openers with a drop cap, arrow keys and buttons. Reads `GET /studio/books/:id/manuscript`.
- **History:** per-chapter sheet listing kept copies (on finish, every 20 saves); restore keeps today's text first as a `before-restore` revision.
- **Creative Box:** capture idea, favourite, make a book or a poem (server promotes in one transaction), trash.
- **Trash:** everything deleted, restore each, empty with press-and-hold.

## API additions

`GET/PUT /studio/books/:id/notes[/:kind]`, `GET /studio/books/:id/manuscript`, `GET /studio/sections/:id/revisions`, `POST /studio/sections/:id/revisions/:revisionId/restore`; `GET /studio/books` now includes `chapterCount`. Migration `0002_misty_mystique.sql`.

## Not in this round

Drag to reorder, inline images with captions, bubble menu, focus and typewriter modes, poems screens (Phase 4), reader-facing pages (Phase 5), a revisions browser for the on-device conflict backups.
