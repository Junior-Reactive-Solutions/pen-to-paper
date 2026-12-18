import { and, eq, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { Database } from "@ptp/db";

export function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function slugify(text: string): string {
  const s = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return s || "untitled";
}

/** A slug nobody else has: "my-novel", then "my-novel-2", "my-novel-3". */
export async function uniqueSlug(
  db: Database,
  table: PgTable,
  slugColumn: PgColumn,
  title: string,
): Promise<string> {
  const base = slugify(title);
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const rows = await db
      .select({ one: sql<number>`1` })
      .from(table)
      .where(eq(slugColumn, candidate))
      .limit(1);
    if (rows.length === 0) return candidate;
  }
  return `${base}-${Date.now()}`;
}

/** Escape LIKE wildcards so a search for "100%" means 100%. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

export function all(...conds: Array<SQL | undefined>) {
  return and(...conds);
}

/**
 * Cleans a name typed by a person before it is stored: control and invisible characters go,
 * angle brackets go (so it can never be read as markup), spaces collapse, and it is trimmed and
 * cut to length. The screen also escapes everything it draws; this is the second lock.
 */
export function cleanName(input: string, max = 80): string {
  return (
    input
      .normalize("NFKC")
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max)
  );
}
