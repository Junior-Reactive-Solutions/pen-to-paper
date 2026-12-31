import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { injectMeta, shareRewrite, sitemapXml, type ShareMeta } from "./share";
import { createHarness, type Caller, type Harness } from "./test/harness";

const TEMPLATE = `<!doctype html><html><head><title>Pen to Paper</title>
<meta name="description" content="old" />
<meta property="og:title" content="Pen to Paper" />
<meta name="twitter:title" content="Pen to Paper" />
<link rel="canonical" href="https://old.example/" />
</head><body><div id="root"></div></body></html>`;

const meta = (over: Partial<ShareMeta> = {}): ShareMeta => ({
  title: "A | Pen",
  description: "d",
  url: "https://x.test/read",
  image: "https://x.test/i.png",
  imageAlt: "alt",
  type: "website",
  jsonLd: null,
  ...over,
});

describe("injectMeta", () => {
  it("replaces the defaults instead of adding a second set", () => {
    const out = injectMeta(TEMPLATE, meta({ title: "Moths | Pen to Paper" }));
    expect(out.match(/<title>/g)).toHaveLength(1);
    expect(out).toContain("<title>Moths | Pen to Paper</title>");
    expect(out.match(/property="og:title"/g)).toHaveLength(1);
    expect(out.match(/name="description"/g)).toHaveLength(1);
    expect(out).not.toContain("old.example");
    expect(out).toContain('<div id="root">');
  });

  it("escapes a hostile title so it cannot add markup", () => {
    const out = injectMeta(
      TEMPLATE,
      meta({ title: `"><script>alert(1)</script>`, description: `<img src=x onerror=1>` }),
    );
    expect(out).not.toContain("<script>alert(1)");
    expect(out).not.toContain("<img src=x");
    expect(out).toContain("&lt;script&gt;");
  });

  it("cannot be broken out of through the JSON-LD block", () => {
    const out = injectMeta(
      TEMPLATE,
      meta({ jsonLd: { name: "</script><script>alert(1)</script>" } }),
    );
    expect(out).not.toContain("</script><script>alert");
    expect(out.match(/<script type="application\/ld\+json">/g)).toHaveLength(1);
  });
});

describe("shareRewrite", () => {
  const map = (p: string) => shareRewrite(new URL(`https://x.test${p}`))?.pathname ?? null;
  it("sends reader pages and the sitemap to the API's own routes", () => {
    expect(map("/read")).toBe("/api/share");
    expect(map("/read/n/the-salt-road")).toBe("/api/share/n/the-salt-road");
    expect(map("/read/p/lamp")).toBe("/api/share/p/lamp");
    expect(map("/sitemap.xml")).toBe("/api/sitemap");
  });
  it("leaves everything else alone", () => {
    expect(map("/api/health")).toBeNull();
    expect(map("/reading")).toBeNull();
    expect(map("/library")).toBeNull();
  });
  it("keeps the query string", () => {
    expect(shareRewrite(new URL("https://x.test/read/n/a?ref=1"))?.search).toBe("?ref=1");
  });
});

describe("sitemapXml", () => {
  it("lists addresses with dates and escapes them", () => {
    const xml = sitemapXml("https://x.test", [
      { path: "/read/n/a&b", lastmod: new Date("2026-02-03") },
    ]);
    expect(xml).toContain("<loc>https://x.test/read/n/a&amp;b</loc>");
    expect(xml).toContain("<lastmod>2026-02-03</lastmod>");
  });
});

describe("share pages", () => {
  let h: Harness;
  let call: Caller;
  beforeAll(async () => {
    h = await createHarness({ loadIndexHtml: async () => TEMPLATE, siteUrl: "https://pen.test" });
  });
  beforeEach(async () => {
    await h.reset();
    call = (await h.author()).call;
  });
  afterAll(() => h.close());

  const json = async (r: Response) => (await r.json()) as Record<string, any>;
  async function publishedBook() {
    const b = await json(
      await call("/studio/books", { method: "POST", body: { title: "The Salt Road" } }),
    );
    await call(`/studio/books/${b.id}`, {
      method: "PATCH",
      body: { logline: "A woman walks a salt road.", status: "published", visibility: "public" },
    });
    return b;
  }

  it("gives a published novel its own title, description and book data", async () => {
    const b = await publishedBook();
    const res = await h.anonymous(`/share/n/${b.slug}`);
    const html = await res.text();
    expect(res.status).toBe(200);
    expect(html).toContain("<title>The Salt Road | Pen to Paper</title>");
    expect(html).toContain("A woman walks a salt road.");
    expect(html).toContain(`https://pen.test/read/n/${b.slug}`);
    expect(html).toContain('"@type":"Book"');
  });

  it("serves the chapter address with the book's meta", async () => {
    const b = await publishedBook();
    const html = await (await h.anonymous(`/share/n/${b.slug}/some-chapter-id`)).text();
    expect(html).toContain("The Salt Road | Pen to Paper");
  });

  it("answers a share address with a null character as not found", async () => {
    expect((await h.anonymous("/share/n/%00")).status).toBe(404);
  });

  it("does not reveal a draft book, answering not found but still serving the app", async () => {
    const b = await json(
      await call("/studio/books", { method: "POST", body: { title: "Secret Draft" } }),
    );
    const res = await h.anonymous(`/share/n/${b.slug}`);
    const html = await res.text();
    expect(res.status).toBe(404);
    expect(html).not.toContain("Secret Draft");
    expect(html).toContain('<div id="root">');
  });

  it("describes a published poem by its first lines", async () => {
    const p = await json(
      await call("/studio/poems", {
        method: "POST",
        body: { title: "Lamp", genre: "romance", contentText: "I kept the lamp lit\nfor you" },
      }),
    );
    await call(`/studio/poems/${p.id}`, {
      method: "PATCH",
      body: { version: 1, status: "published", visibility: "public" },
    });
    const html = await (await h.anonymous(`/share/p/${p.slug}`)).text();
    expect(html).toContain("Lamp | Pen to Paper");
    expect(html).toContain("I kept the lamp lit / for you");
  });

  it("serves the catalogue page with the default words", async () => {
    const html = await (await h.anonymous("/share/")).text();
    expect(html).toContain("Reading Room | Pen to Paper");
  });

  it("lists only published work in the sitemap", async () => {
    const b = await publishedBook();
    const draft = await json(
      await call("/studio/books", { method: "POST", body: { title: "Hidden" } }),
    );
    const xml = await (await h.anonymous("/sitemap")).text();
    expect(xml).toContain(`/read/n/${b.slug}`);
    expect(xml).not.toContain(draft.slug);
    expect(xml).toContain("https://pen.test/read</loc>");
  });
});
