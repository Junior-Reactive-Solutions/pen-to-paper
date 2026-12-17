// @vitest-environment node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./color";
import { CONTRAST_PAIRS, LAMPLIGHT, LAMPLIGHT_OVERRIDES, PAPER, type TokenName } from "./palette";

describe.each([
  ["Paper", PAPER],
  ["Lamplight", LAMPLIGHT],
] as const)("%s contrast", (_name, theme) => {
  it.each(CONTRAST_PAIRS)("$fg on $bg reaches $min:1", ({ fg, bg, min }) => {
    expect(contrastRatio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(min);
  });
});

const css = readFileSync(fileURLToPath(new URL("./tokens.css", import.meta.url)), "utf8");
const darkStart = css.indexOf(':root[data-theme="dark"]');
const lightBlock = css.slice(0, darkStart);
const darkBlock = css.slice(darkStart);

function readTokens(block: string): Map<string, [number, number, number]> {
  const out = new Map<string, [number, number, number]>();
  const re = /--([a-z-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g;
  for (const m of block.matchAll(re)) {
    out.set(m[1]!, [Number(m[2]) / 100, Number(m[3]), Number(m[4])]);
  }
  return out;
}

describe("tokens.css matches palette.ts", () => {
  const light = readTokens(lightBlock);
  const dark = readTokens(darkBlock);

  it.each(Object.entries(PAPER))("Paper --%s", (name, [l, c, h]) => {
    const token = light.get(name);
    expect(token, `--${name} missing from :root`).toBeDefined();
    expect(token![0]).toBeCloseTo(l, 3);
    expect(token![1]).toBeCloseTo(c, 3);
    expect(token![2]).toBeCloseTo(h, 1);
  });

  it.each(Object.entries(LAMPLIGHT_OVERRIDES))("Lamplight --%s", (name, [l, c, h]) => {
    const token = dark.get(name);
    expect(token, `--${name} missing from the dark block`).toBeDefined();
    expect(token![0]).toBeCloseTo(l, 3);
    expect(token![1]).toBeCloseTo(c, 3);
    expect(token![2]).toBeCloseTo(h, 1);
  });

  it("defines no colour the palette does not know", () => {
    const known = new Set<string>(Object.keys(PAPER));
    for (const name of [...light.keys(), ...dark.keys()]) {
      expect(known.has(name as TokenName), `--${name} is not in palette.ts`).toBe(true);
    }
  });

  it.each(["caption", "small", "body", "reading", "heading", "title", "display"])(
    "defines the --size-%s type token",
    (size) => {
      expect(lightBlock).toMatch(new RegExp(`--size-${size}:`));
    },
  );
});
