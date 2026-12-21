import { describe, expect, it } from "vitest";
import type { PublicBookDetail, PublicPoem } from "../lib/public";
import { TOKENS } from "./card";
import { novelItem, poemItem } from "./items";

const poem = (aesthetic: unknown): PublicPoem => ({
  id: "1",
  title: "Lamp",
  slug: "lamp",
  genre: "romance",
  aesthetic,
  publishedAt: null,
  likes: 0,
  contentText: "first line\nsecond\n\nnext stanza",
  author: "The Author",
});

describe("share items", () => {
  it("uses the cover picture of a novel, and its cloth when there is none", () => {
    const base = {
      id: "b",
      title: "Moths",
      subtitle: null,
      slug: "moths",
      logline: null,
      genre: null,
      tags: [],
      wordCount: 0,
      publishedAt: null,
      likes: 0,
      blurb: null,
      chapters: [],
      author: "The Author",
    };
    const pictured = novelItem({
      ...base,
      coverStyle: { kind: "image", url: "https://x.test/c.jpg" },
    } as PublicBookDetail);
    expect(pictured.picture).toBe("https://x.test/c.jpg");
    expect(pictured.url).toMatch(/\/read\/n\/moths$/);
    const cloth = novelItem({
      ...base,
      coverStyle: { kind: "cloth", cloth: "wash" },
    } as PublicBookDetail);
    expect(cloth.picture).toBeUndefined();
    expect(cloth.plain).toEqual({ fill: TOKENS.wash, text: TOKENS.ink });
  });

  it("writes dark words on a paper poem and light, shaded words on a dark picture", () => {
    const light = poemItem(poem({ background: { kind: "preset", preset: "paper" } }));
    expect(light.plain.text).toBe(TOKENS.ink);
    expect(light.lines).toEqual(["first line", "second"]);
    const dark = poemItem(
      poem({
        background: { kind: "image", url: "https://x.test/p.jpg", average: "#1a2233" },
        font: "caveat",
      }),
    );
    expect(dark.plain.text).toBe(TOKENS.paper);
    expect(dark.veil!.opacity).toBeGreaterThanOrEqual(0.35);
    expect(dark.font).toContain("Caveat");
    expect(dark.italic).toBe(false);
    expect(poemItem(poem({ font: "fraunces" })).italic).toBe(true);
    expect(dark.url).toMatch(/\/read\/p\/lamp$/);
  });
});
