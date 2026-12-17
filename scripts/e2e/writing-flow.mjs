// End-to-end check of the promise "never lose a word", in a real browser.
// Run with the dev servers up (pnpm dev) and the author seeded:
//   E2E_EMAIL=... E2E_PASSWORD=... pnpm e2e
// Uses the Chrome or Edge already installed; nothing is downloaded. It creates one book and
// leaves it in the trash-able library, so point it at a local database, never at real work.
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE ?? "http://localhost:7800";
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
if (!email || !password) throw new Error("Set E2E_EMAIL and E2E_PASSWORD (a local test author).");
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE))
  throw new Error("E2E only runs against localhost.");

const exe = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
if (!exe) throw new Error("Install Chrome or Edge to run the end-to-end flow.");

const steps = [];
const ok = (name) => {
  steps.push(name);
  console.log(`  ok  ${name}`);
};
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FAILED: ${msg}`);
};

const browser = await chromium.launch({ executablePath: exe, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const status = () => page.locator("[data-status]");
const WORDS = "The lamp burned low and she kept writing through the dark.";

try {
  // Signed out, the studio sends her to sign in.
  await page.goto(`${BASE}/library`);
  await page.waitForURL("**/sign-in");
  ok("signed-out visit to the library lands on sign-in");

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/library");
  ok("signing in opens the library");

  await page.getByLabel("Title of the new book").fill(`E2E ${Date.now()}`);
  await page.getByRole("button", { name: /Start book/ }).click();
  await page.waitForURL(/\/library\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByRole("list", { name: "Chapters" }).getByRole("listitem").nth(1).waitFor();
  ok("a book with two chapters is started");

  await page
    .getByRole("list", { name: "Chapters" })
    .getByRole("link", { name: /Untitled/ })
    .first()
    .click();
  await page.waitForURL(/\/studio\/chapters\//);
  const chapterId = page.url().split("/").pop();
  await page.getByRole("textbox", { name: "Chapter text" }).click();
  await page.keyboard.type("It began with salt. ");
  await status().and(page.locator('[data-status="saved"]')).waitFor();
  ok("typing saves to the server");

  // Cut the network. Writing must carry on, and say where the words are.
  await context.setOffline(true);
  await page.keyboard.type(WORDS);
  await page.locator('[data-status="offline"]').waitFor({ timeout: 15000 });
  const local = await page.evaluate(async () => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open("pen-to-paper");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const rows = await new Promise((res) => {
      const q = db.transaction("drafts").objectStore("drafts").getAll();
      q.onsuccess = () => res(q.result);
    });
    return rows[0]?.contentText ?? "";
  });
  assert(local.includes(WORDS), "offline words are in IndexedDB");
  ok("offline: every word is on the device and the page says so");

  // Back online: the words must reach the server by themselves.
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await page.locator('[data-status="saved"]').waitFor({ timeout: 15000 });
  const server = await page.evaluate(
    async (id) => (await (await fetch(`/api/studio/sections/${id}`)).json()).contentText,
    chapterId,
  );
  assert(server.includes(WORDS), "server received the offline words");
  ok("back online: the words reach the server");

  // Finish and next chapter.
  await page.getByRole("button", { name: "Finish and next chapter" }).click();
  await page.waitForURL(
    (u) => u.pathname.startsWith("/studio/chapters/") && !u.pathname.endsWith(chapterId),
    { timeout: 15000 },
  );
  ok("finishing opens the next chapter");

  // Preview shows what she wrote.
  await page.getByRole("link", { name: "Back to the book" }).click();
  await page
    .getByRole("tab", { name: "Preview" })
    .or(page.getByRole("button", { name: "Preview" }))
    .first()
    .click();
  await page.getByText("Chapter 1").first().waitFor();
  assert(
    (await page.locator("article").innerText()).includes("It began with salt"),
    "preview shows the chapter",
  );
  ok("preview shows the chapter as a reader would see it");

  // A poem: genre, words, a look, saved to the server.
  await page.goto(`${BASE}/poems`);
  await page.getByRole("tab", { name: /Gothic/ }).click();
  await page.getByRole("button", { name: /New poem/ }).click();
  await page.waitForURL(/\/poems\/[0-9a-f-]{36}$/);
  const poemId = page.url().split("/").pop();
  await page.getByLabel("Poem title").fill("Crypt door");
  await page.getByLabel("Poem text").fill("Dust remembers\nevery name\n\nthe candle forgot");
  await page.getByRole("button", { name: "Night sky" }).click();
  await page.getByRole("button", { name: "Crescent" }).click();
  await page.locator('[data-status="saved"]').waitFor({ timeout: 15000 });
  const poem = await page.evaluate(
    async (id) => (await fetch(`/api/studio/poems/${id}`)).json(),
    poemId,
  );
  assert(poem.genre === "gothic", "genre saved");
  assert(poem.contentText.includes("every name\n\nthe candle"), "line breaks and stanzas kept");
  assert(
    poem.aesthetic?.background?.preset === "night" && poem.aesthetic?.ornament === "crescent",
    "look saved",
  );
  ok("a gothic poem keeps its line breaks, genre and night-sky look");

  console.log(`\n${steps.length} steps passed.`);
} catch (err) {
  console.error(`\nFailed after ${steps.length} steps:`, err.message);
  await page.screenshot({ path: "e2e-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
