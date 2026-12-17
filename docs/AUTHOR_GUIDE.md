# Pen to Paper: a guide for the author

This guide is for you, the writer. It needs no technical knowledge. Screenshots can be added once the site is live on its own address.

## Signing in

Open the site and choose the pencil icon, or go to `/sign-in`. Use the email and password you were given. Only you can sign in; readers never see the studio.

## Your words are safe

Everything you type is saved on your own device first, and then sent to the server a moment later. The small status beside the title tells you where you are:

- **Saved**: it is on the server.
- **Saving**: a moment, it is on its way.
- **Offline, kept on this device**: no internet. Keep writing. The words are safe and will send themselves when you are back online.
- **Changed on another device**: you edited the same page on two devices. Nothing is overwritten. You choose which version to keep.

## Novels

1. **Library**: type a title and choose _Start book_. Each book stands on the shelf with a cover.
2. Open a book. The tabs are **Chapters**, **Outline**, **Notes**, **Preview**, **Publish** and **Settings**.
3. **Chapters**: add a chapter, a prologue or an epilogue. Open one to write. When a chapter is done, choose _Finish_ and the next chapter opens for you. Use the arrows to reorder.
4. **Outline** holds a card for each chapter's summary. **Notes** holds characters, places and plot.
5. **Preview** shows the book as a reader would see it, page by page.
6. **Settings**: title, blurb, genre and the cover. Pick a cloth and ornament, or upload a picture.

## Poems

Open **Poems**, choose a mood (genre) and _New poem_. Write in the box; every line break and blank line is kept. The **Look** tab changes the background, layout, ornament and font. If the words would be hard to read on a picture, a message tells you and offers a one-click fix.

## Creative Box

Ideas, plots and summaries that are not a book yet. Heart the ones you love, attach one to a book, or turn one into a poem.

## Publishing

Nothing is public until you say so.

- **A book**: open it, choose the **Publish** tab. First publish the chapters you want readers to open, then _hold_ the _Publish book_ button until it fills. Hold the same button, now _Take down_, to withdraw it.
- **A poem**: in the poem editor, hold _Publish_.

Readers find published work in the **Reading Room** (the Reading Room link). They can switch the page between Paper, Sepia and Night, make the text larger, and give a heart (one per device).

## Search and shortcuts

Press **Ctrl+K** anywhere to search your work. Press **?** to see every shortcut. Copy, cut, paste, undo and redo work exactly as they always do.

## Trash

Deleted things go to **Trash** and stay for 30 days. Restore them from there. Deleting for good needs a hold, so it cannot happen by accident.

## When something goes wrong

- **The page says it could not reach the studio**: you are offline or the server is waking. Wait a few seconds and try again. Your words are safe on the device.
- **I cannot sign in**: check the email and password, then ask the person who set up the site to reset the password.
- **A published page looks wrong or should not be public**: open the book or poem and take it down. It disappears from the Reading Room at once.

## For whoever looks after the site

- A weekly encrypted backup runs on GitHub (needs the `DATABASE_URL` and `BACKUP_PASSPHRASE` repository secrets). Restore with `scripts/backup/restore.sh` into an empty database. The steps were rehearsed once on 2026-12-17.
- Keep the backup passphrase somewhere other than the repository. Without it a backup cannot be opened.
- A daily health check calls `/api/health`.
