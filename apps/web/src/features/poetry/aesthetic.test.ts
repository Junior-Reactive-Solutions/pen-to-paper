import { describe, expect, it } from "vitest";
import { POEM_GENRES as PoemGenreList } from "@ptp/shared";
import { DEFAULT_AESTHETIC, normaliseAesthetic, readability, stanzas } from "./aesthetic";
import { contrast, hexToRgb, MIN_CONTRAST } from "./contrast";
import { GENRES } from "./genres";

describe("normaliseAesthetic", () => {
  it("fills in a complete look from nothing", () => {
    expect(normaliseAesthetic(null)).toEqual(DEFAULT_AESTHETIC);
    expect(normaliseAesthetic({})).toEqual(DEFAULT_AESTHETIC);
  });

  it("drops anything unknown or unsafe rather than trusting it", () => {
    const a = normaliseAesthetic({
      background: { kind: "image", url: "javascript:alert(1)", blur: 999 },
      template: "wallpaper",
      font: "comic",
      overlay: { color: "red", opacity: 5 },
      ornament: "skull",
    });
    expect(a.background.kind).toBe("preset");
    expect(a.background.url).toBeUndefined();
    expect(a.background.blur).toBe(12);
    expect(a.template).toBe("card");
    expect(a.font).toBe("literata");
    expect(a.overlay).toEqual({ color: "ink", opacity: 0.9 });
    expect(a.ornament).toBe("none");
  });

  it("keeps a good https picture and its settings", () => {
    const a = normaliseAesthetic({
      background: {
        kind: "image",
        url: "https://img.test/a.jpg",
        blur: 4,
        focal: { x: 20, y: 80 },
      },
    });
    expect(a.background).toMatchObject({
      kind: "image",
      url: "https://img.test/a.jpg",
      blur: 4,
      focal: { x: 20, y: 80 },
    });
  });
});

describe("readability", () => {
  it("passes every built-in preset as it stands", () => {
    for (const preset of ["paper", "linen", "watercolour", "night"] as const) {
      const a = normaliseAesthetic({ background: { preset } });
      expect(readability(a).ok, preset).toBe(true);
    }
  });

  it("warns on a picture of unknown brightness until an overlay is added", () => {
    const base = { background: { kind: "image", url: "https://img.test/a.jpg" } };
    expect(readability(normaliseAesthetic(base)).ok).toBe(false);
    expect(
      readability(normaliseAesthetic({ ...base, overlay: { color: "ink", opacity: 0.7 } })).ok,
    ).toBe(true);
  });

  it("uses the measured average of a picture when we have one", () => {
    const dark = {
      background: { kind: "image", url: "https://img.test/a.jpg", average: "#101010" },
    };
    expect(readability(normaliseAesthetic(dark)).ok).toBe(true);
  });
});

describe("genre ribbons", () => {
  it("have readable text on every ribbon", () => {
    for (const [name, g] of Object.entries(GENRES)) {
      expect(contrast(hexToRgb(g.ribbon), hexToRgb(g.onRibbon)), name).toBeGreaterThanOrEqual(
        MIN_CONTRAST,
      );
    }
  });
  it("cover all eight genres", () => {
    expect(Object.keys(GENRES)).toHaveLength(8);
    expect(PoemGenreList).toHaveLength(8);
  });
});

describe("stanzas", () => {
  it("keeps line breaks inside a stanza and splits on blank lines", () => {
    expect(stanzas("a\nb\n\nc\n\n\n\nd")).toEqual([["a", "b"], ["c"], ["d"]]);
  });
  it("ignores empty input and Windows line endings", () => {
    expect(stanzas("")).toEqual([]);
    expect(stanzas("a\r\nb\r\n\r\nc")).toEqual([["a", "b"], ["c"]]);
  });
});
