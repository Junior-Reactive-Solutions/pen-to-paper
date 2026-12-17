#!/usr/bin/env bash
# Makes an encrypted copy of the database. Needs: DATABASE_URL, BACKUP_PASSPHRASE; pg_dump and gpg installed.
# Output: backups/pen-to-paper-YYYYMMDD-HHMM.sql.gz.gpg  (the folder is git-ignored; never commit a backup)
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
out_dir="${BACKUP_DIR:-backups}"
mkdir -p "$out_dir"
file="$out_dir/pen-to-paper-$(date -u +%Y%m%d-%H%M).sql.gz.gpg"
pg_dump --no-owner --no-privileges --format=plain "$DATABASE_URL" \
  | gzip -9 \
  | gpg --batch --yes --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --symmetric --cipher-algo AES256 -o "$file"
echo "Wrote $file ($(wc -c <"$file") bytes)"
