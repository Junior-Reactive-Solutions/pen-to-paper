# Handing the site to the author

The live site holds two example novels and two example poems (tagged _example_). Everything else was removed on 2026-12-18.

## Before the handover

1. Ask the author to open the site and use _Register_ with their own email and a password only they know.
2. Run, with the live `DATABASE_URL` in the environment:
   `NEW_AUTHOR_EMAIL=their@email pnpm --filter @ptp/api handover`
   Their account becomes the author's, the shelf moves to it, and the old writer account becomes an ordinary reader. Add `--delete-old` to remove the old account entirely.
3. The author signs in at `/sign-in` and lands in the studio. Give them `docs/AUTHOR_GUIDE.md`.
4. Delete the two examples when ready (studio, or `pnpm --filter @ptp/api seed:demo --remove`).

## Accounts to retire

- `writer@test.com` (password in the chat history): handled by step 2.
- Any personal reader accounts used for testing: delete from the database or leave as readers.
- Rotate the Neon database password and update `DATABASE_URL` on Vercel. Keep `BETTER_AUTH_SECRET`.

## Ownership to move to the author

- GitHub repository (Junior-Reactive-Solutions/pen-to-paper): transfer or add them as admin.
- Vercel project `pen-to-paper` and Neon project `lingering-union-57307210`: move or invite them.
- Payments: set `BILLING_ENABLED=true`, `BILLING_PROVIDER=flutterwave`, `FLUTTERWAVE_SECRET_KEY` and `FLUTTERWAVE_WEBHOOK_HASH` on Vercel (webhook `/api/billing/callback`). Until then every book reads free.
- Uploaded pictures are kept in the database, so they move with it. Cloudinary keys are optional. The sample covers hotlink Unsplash.
- Backups: GitHub secrets `DATABASE_URL` and `BACKUP_PASSPHRASE`; store the passphrase outside the repository.
