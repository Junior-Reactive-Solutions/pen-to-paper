import { describe, expect, it } from "vitest";
import { cardPalette, mix, openingLines, shareText, TOKENS, wrap, type ShareItem } from "./card";

const item: ShareItem = {
  kind: "novel",
  title: "Rain Over Kampala",
  author: "The Author",
  slug: "rain-over-kampala",
  url: "https://example.test/read/n/rain-over-kampala",
  plain: { fill: TOKENS.ink, text: TOKENS.paper },
};

describe("share card", () => {
  it("mixes colours", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mix("#102030", "#102030", 0.3)).toBe("#102030");
  });

  it("has three backgrounds drawn from the tokens, the glow from the picture", () => {
    expect(cardPalette("paper").card).toBe(TOKENS.page);
    expect(cardPalette("lamplight").bottom).toBe(TOKENS.night);
    const glow = cardPalette("glow", "#c03030");
    expect(glow.top).toBe("#c03030");
    expect(glow.bottom).toBe(TOKENS.night);
    expect(glow.card).toBe(mix(TOKENS.night, "#c03030", 0.3));
    expect(cardPalette("glow").top).toBe(TOKENS.sepia);
  });

  it("keeps light text readable on the glow card even for a white picture", () => {
    const card = cardPalette("glow", "#ffffff").card;
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const ratio = (lum(TOKENS.nightText) + 0.05) / (lum(card) + 0.05);
    expect(ratio).toBeGreaterThan(4.5);
  });

  it("takes the first stanza of a poem, at most four lines", () => {
    expect(openingLines("one\ntwo\n\nthree")).toEqual(["one", "two"]);
    expect(openingLines("a\nb\nc\nd\ne")).toEqual(["a", "b", "c", "d…"]);
    expect(openingLines("")).toEqual([]);
  });

  it("wraps a title and cuts it with an ellipsis", () => {
    const measure = (s: string) => s.length * 10;
    expect(wrap(measure, "The Lighthouse Keeper's Daughter", 150, 2)).toEqual([
      "The Lighthouse",
      "Keeper's…",
    ]);
    expect(wrap(measure, "Short", 150, 2)).toEqual(["Short"]);
  });

  it("puts the link in the shared words", () => {
    expect(shareText(item)).toBe(
      'Read "Rain Over Kampala" by The Author on Pen to Paper: https://example.test/read/n/rain-over-kampala',
    );
  });
});
