// Fails the build when the shipped files outgrow their budgets. Run after `pnpm build`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const dir = "apps/web/dist/assets";
const KB = 1024;
// Budgets are gzip sizes. The entry budget is the brief's 180 KB target plus a little headroom;
// ratchet it down as the entry bundle is split.
const BUDGETS = { entryJs: 190 * KB, anyLazyJs: 150 * KB, css: 40 * KB };

const files = readdirSync(dir).map((f) => ({
  f,
  size: gzipSync(readFileSync(join(dir, f))).length,
  raw: statSync(join(dir, f)).size,
}));
const js = files.filter((x) => x.f.endsWith(".js")).sort((a, b) => b.size - a.size);
const css = files.filter((x) => x.f.endsWith(".css"));
const entry = js.find((x) => x.f.startsWith("index-"));
const lazy = js.filter((x) => x !== entry);
const biggestLazy = lazy[0];
const cssTotal = css.reduce((n, x) => n + x.size, 0);

const rows = [
  ["entry script", entry?.size ?? 0, BUDGETS.entryJs, entry?.f],
  ["largest lazy script", biggestLazy?.size ?? 0, BUDGETS.anyLazyJs, biggestLazy?.f],
  ["all styles", cssTotal, BUDGETS.css, `${css.length} files`],
];
let failed = false;
for (const [name, size, max, file] of rows) {
  const ok = size <= max;
  failed ||= !ok;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${name}: ${(size / KB).toFixed(1)} KB of ${(max / KB).toFixed(0)} KB (${file})`,
  );
}
if (failed) {
  console.error(
    "\nA budget was exceeded. Split the code or raise the budget on purpose, with a reason in DECISIONS.md.",
  );
  process.exit(1);
}
