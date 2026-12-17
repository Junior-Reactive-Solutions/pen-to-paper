#!/usr/bin/env bash
# Restores an encrypted backup into an EMPTY database. Needs: TARGET_DATABASE_URL, BACKUP_PASSPHRASE; psql and gpg.
# Usage: scripts/backup/restore.sh backups/pen-to-paper-20261218-0600.sql.gz.gpg
set -euo pipefail
: "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL (an empty database, never the live one)}"
: "${BACKUP_PASSPHRASE:?Set BACKUP_PASSPHRASE}"
file="${1:?Give the backup file}"
gpg --batch --quiet --pinentry-mode loopback --passphrase "$BACKUP_PASSPHRASE" --decrypt "$file" \
  | gunzip \
  | psql --quiet --set ON_ERROR_STOP=1 "$TARGET_DATABASE_URL"
echo "Restored $file"
