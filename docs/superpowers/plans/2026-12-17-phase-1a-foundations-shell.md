# Phase 1a — Foundations and Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** OKLCH colour tokens with tested contrast, a type scale, an icon wrapper and the sidebar-and-dock app shell (with phone tab bar, shared sheet and routes), as specified in `docs/superpowers/specs/2026-12-17-phase-1a-foundations-shell-design.md`.

**Architecture:** `packages/ui` becomes a tested package: `color.ts` (OKLCH maths), `palette.ts` (source of truth for every colour, plus the contrast pairs), `tokens.css` (hand-written OKLCH kept in sync with `palette.ts` by a test) and `Icon.tsx`. `apps/web/src/shell/` holds the layout pieces; `AppShell` is a react-router layout route that owns theme, sidebar state and shortcuts, and renders `Sidebar` plus `Dock` from 768px up or `TabBar` below. Pages live in `apps/web/src/pages/`.

**Tech Stack:** React 19, react-router 8, motion 15, Tailwind v4, Phosphor icons, Vitest 5 with Testing Library and jsdom.

**Conventions:** run commands from the repo root `D:/Junior Reactive Projects/Novel-editor`. Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No emojis anywhere. Sentence case in UI copy.

---

## File map

| File                                        | Status  | Responsibility                        |
| ------------------------------------------- | ------- | ------------------------------------- |
| `packages/ui/package.json`                  | modify  | exports, scripts, test deps           |
| `packages/ui/tsconfig.json`                 | create  | TS config for the package             |
| `packages/ui/vitest.config.ts`              | create  | jsdom test env                        |
| `packages/ui/src/test-setup.ts`             | create  | jest-dom matchers                     |
| `packages/ui/src/color.ts`                  | create  | OKLCH to sRGB, contrast, hex          |
| `packages/ui/src/color.test.ts`             | create  | maths tests                           |
| `packages/ui/src/palette.ts`                | create  | colour values and contrast pairs      |
| `packages/ui/src/palette.test.ts`           | create  | contrast and tokens.css sync tests    |
| `packages/ui/src/tokens.css`                | rewrite | OKLCH tokens, roles, type scale       |
| `packages/ui/src/Icon.tsx`                  | create  | Phosphor wrapper                      |
| `packages/ui/src/Icon.test.tsx`             | create  | wrapper tests                         |
| `apps/web/src/index.css`                    | modify  | Tailwind theme mapping for new tokens |
| `apps/web/src/test/viewport.ts`             | create  | `matchMedia` stub for tests           |
| `apps/web/src/test-setup.ts`                | modify  | default viewport, clear storage       |
| `apps/web/src/hooks/useMediaQuery.ts`       | create  | media query hook, `WIDE`              |
| `apps/web/src/hooks/useSidebar.ts`          | create  | remembered sidebar state              |
| `apps/web/src/hooks/hooks.test.ts`          | create  | hook tests                            |
| `apps/web/src/shell/Sheet.tsx`              | create  | dialog primitive                      |
| `apps/web/src/components/ShortcutSheet.tsx` | rewrite | uses `Sheet`                          |
| `apps/web/src/shell/nav.ts`                 | create  | section list                          |
| `apps/web/src/shell/Sidebar.tsx`            | create  | sidebar                               |
| `apps/web/src/shell/Dock.tsx`               | create  | floating dock                         |
| `apps/web/src/shell/TabBar.tsx`             | create  | phone tab bar                         |
| `apps/web/src/shell/AppShell.tsx`           | create  | layout route                          |
| `apps/web/src/shell/shell.test.tsx`         | create  | shell tests                           |
| `apps/web/src/pages/StudioProgress.tsx`     | create  | today's progress page content         |
| `apps/web/src/pages/SectionPage.tsx`        | create  | placeholder section page              |
| `apps/web/src/pages/NotFound.tsx`           | create  | unknown path view                     |
| `apps/web/src/App.tsx`                      | rewrite | routes only                           |
| `apps/web/src/App.test.tsx`                 | modify  | render inside `MemoryRouter`          |
| `apps/web/src/main.tsx`                     | modify  | `BrowserRouter`                       |

---

### Task 1: Test tooling for `packages/ui`

**Files:** modify `packages/ui/package.json`; create `packages/ui/tsconfig.json`, `packages/ui/vitest.config.ts`, `packages/ui/src/test-setup.ts`.

- [ ] **Step 1: Install dev dependencies**

Run:

```bash
pnpm --filter @ptp/ui add -D vitest jsdom @testing-library/react @testing-library/jest-dom react react-dom @types/react @types/react-dom @types/node @phosphor-icons/react typescript
```

Expected: `Done` with no errors.

- [ ] **Step 2: Set exports, scripts and peers**

Edit `packages/ui/package.json` so the top-level keys read (keep the `devDependencies` pnpm wrote):

```json
{
  "name": "@ptp/ui",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./tokens.css": "./src/tokens.css",
    "./Icon": "./src/Icon.tsx",
    "./palette": "./src/palette.ts",
    "./color": "./src/color.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "peerDependencies": {
    "@phosphor-icons/react": "^2.1.10",
    "react": "^19.3.1"
  }
}
```

- [ ] **Step 3: Create config files**

`packages/ui/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "types": ["vitest/globals", "@testing-library/jest-dom", "node"],
    "noEmit": true
  },
  "include": ["src", "vitest.config.ts"]
}
```

`packages/ui/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    globals: true,
  },
});
```

`packages/ui/src/test-setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 4: Confirm the package typechecks**

Run: `pnpm --filter @ptp/ui typecheck`
Expected: exits 0 with no output from `tsc`.

- [ ] **Step 5: Commit**

```bash
git add packages/ui pnpm-lock.yaml
git commit -m "Add test tooling to @ptp/ui"
```

---

### Task 2: OKLCH maths

**Files:** create `packages/ui/src/color.ts`, `packages/ui/src/color.test.ts`.

- [ ] **Step 1: Write the failing test**

`packages/ui/src/color.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { contrastRatio, oklchToSrgb, toHex } from "./color";

describe("color", () => {
  it("converts white and black", () => {
    expect(toHex([1, 0, 0])).toBe("#ffffff");
    expect(toHex([0, 0, 0])).toBe("#000000");
  });

  it("converts the paper colour back to its hex", () => {
    expect(toHex([0.973, 0.014, 74.4])).toBe("#fcf5ec");
  });

  it("measures WCAG contrast", () => {
    expect(contrastRatio([1, 0, 0], [0, 0, 0])).toBeCloseTo(21, 1);
    expect(contrastRatio([0.5, 0.05, 60], [0.5, 0.05, 60])).toBeCloseTo(1, 5);
  });

  it("keeps channels inside 0..1 for out-of-gamut colours", () => {
    for (const v of oklchToSrgb([0.7, 0.4, 140])) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @ptp/ui test`
Expected: FAIL, cannot resolve `./color`.

- [ ] **Step 3: Implement**

`packages/ui/src/color.ts`:

```ts
/** OKLCH as [lightness 0..1, chroma, hue in degrees]. */
export type Oklch = readonly [lightness: number, chroma: number, hue: number];
type Rgb = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Gamma-encoded sRGB channels in 0..1, clamped to the sRGB gamut. */
export function oklchToSrgb([L, C, h]: Oklch): Rgb {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => clamp(toGamma(v))) as Rgb;
}

export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG 2 contrast ratio between two colours (1 to 21). */
export function contrastRatio(a: Oklch, b: Oklch): number {
  const la = relativeLuminance(oklchToSrgb(a));
  const lb = relativeLuminance(oklchToSrgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function toHex(o: Oklch): string {
  return `#${oklchToSrgb(o)
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
```

- [ ] **Step 4: Run the tests**

Run: `pnpm --filter @ptp/ui test`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/color.ts packages/ui/src/color.test.ts
git commit -m "Add OKLCH conversion and contrast maths"
```

---

### Task 3: Palette and contrast rule

**Files:** create `packages/ui/src/palette.ts`, `packages/ui/src/palette.test.ts`.

- [ ] **Step 1: Write the failing contrast test**

`packages/ui/src/palette.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./color";
import { CONTRAST_PAIRS, LAMPLIGHT, PAPER } from "./palette";

describe.each([
  ["Paper", PAPER],
  ["Lamplight", LAMPLIGHT],
] as const)("%s contrast", (_name, theme) => {
  it.each(CONTRAST_PAIRS)("$fg on $bg reaches $min:1", ({ fg, bg, min }) => {
    expect(contrastRatio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(min);
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @ptp/ui test`
Expected: FAIL, cannot resolve `./palette`.

- [ ] **Step 3: Implement the palette**

`packages/ui/src/palette.ts`:

```ts
import type { Oklch } from "./color";

/**
 * Every colour in Pen to Paper ("Ink, Sepia & Paper", D-010), as OKLCH.
 * tokens.css must match these numbers; palette.test.ts enforces it.
 */
export const PAPER = {
  paper: [0.973, 0.014, 74.4], // #fcf5ec, 60 %
  page: [1, 0, 89.9], // #ffffff, 60 %
  "sepia-wash": [0.928, 0.024, 59.4], // #f4e4d8, 30 %
  "sepia-line": [0.865, 0.033, 67.4], // #e2cfbc, 30 %, decorative only
  "sepia-muted": [0.514, 0.062, 66], // #806040, secondary text
  sepia: [0.395, 0.067, 67.7], // #5e3f1b, body text
  vandyke: [0.335, 0.045, 53.2], // #493020
  ink: [0.23, 0.01, 294.8], // #1d1c21, 10 %
  "ink-soft": [0.336, 0.007, 308.2], // #38363a
  blush: [0.845, 0.062, 8.4], // #f1bcc4, at most 2 % of a screen
  "blush-deep": [0.818, 0.044, 0.1], // #ddb8c2
  "on-blush": [0.23, 0.01, 294.8], // text on blush, same in both themes
  danger: [0.46, 0.171, 22.5], // #a21727
} as const satisfies Record<string, Oklch>;

export type TokenName = keyof typeof PAPER;

/** Tokens the dark theme overrides. Everything else is shared with Paper. */
export const LAMPLIGHT_OVERRIDES = {
  paper: [0.216, 0.007, 67.4], // #1c1916
  page: [0.26, 0.019, 59.7], // #2b221b
  "sepia-wash": [0.306, 0.028, 59.6], // #3a2c21
  "sepia-line": [0.362, 0.031, 60.7], // #4a3a2d
  "sepia-muted": [0.881, 0.058, 78.8], // #edd4ad
  sepia: [0.938, 0.02, 74.7], // #f3e9dc
  vandyke: [0.938, 0.02, 74.7],
  ink: [0.938, 0.02, 74.7],
  "ink-soft": [0.865, 0.033, 67.4],
  danger: [0.705, 0.171, 22.5],
} as const satisfies Partial<Record<TokenName, Oklch>>;

export const LAMPLIGHT: Record<TokenName, Oklch> = { ...PAPER, ...LAMPLIGHT_OVERRIDES };

const TEXT: TokenName[] = ["sepia", "sepia-muted", "vandyke", "ink", "danger"];
const SURFACES: TokenName[] = ["paper", "page", "sepia-wash"];

/** Pairs that carry text. All must reach WCAG AA (4.5:1) in both themes. */
export const CONTRAST_PAIRS: ReadonlyArray<{ fg: TokenName; bg: TokenName; min: number }> = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => ({ fg, bg, min: 4.5 }))),
  { fg: "on-blush", bg: "blush", min: 4.5 },
  { fg: "paper", bg: "ink", min: 4.5 }, // primary buttons
];
```

- [ ] **Step 4: Run the tests**

Run: `pnpm --filter @ptp/ui test`
Expected: PASS. 17 pairs times 2 themes, plus the colour tests.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/palette.ts packages/ui/src/palette.test.ts
git commit -m "Add the OKLCH palette with a tested AA contrast rule"
```

---

### Task 4: Tokens in OKLCH and the type scale

**Files:** rewrite `packages/ui/src/tokens.css`; modify `packages/ui/src/palette.test.ts`, `apps/web/src/index.css`.

- [ ] **Step 1: Add the failing sync test**

Append to `packages/ui/src/palette.test.ts`, and merge the new imports into the existing import lines so each module is imported once:

```ts
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LAMPLIGHT_OVERRIDES, type TokenName } from "./palette";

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
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @ptp/ui test`
Expected: FAIL. The current tokens are hex, so every `--<name> missing` assertion fails, and the size tokens are absent.

- [ ] **Step 3: Rewrite `packages/ui/src/tokens.css`**

```css
/*
 * Pen to Paper design tokens: "Ink, Sepia & Paper" (D-010).
 * Colours come from A Dictionary of Color Combinations (Vol. 1). packages/ui/src/palette.ts is the
 * source of truth; palette.test.ts keeps this file in sync and checks AA contrast in both themes.
 * 60 % paper and page, 30 % sepia, 10 % ink. Blush is at most 2 % of a screen.
 */
:root {
  /* 60 % */
  --paper: oklch(97.3% 0.014 74.4); /* #fcf5ec */
  --page: oklch(100% 0 89.9); /* #ffffff */

  /* 30 % */
  --sepia-wash: oklch(92.8% 0.024 59.4); /* #f4e4d8 */
  --sepia-line: oklch(86.5% 0.033 67.4); /* #e2cfbc, decorative only, never text */
  --sepia-muted: oklch(51.4% 0.062 66); /* #806040 */
  --sepia: oklch(39.5% 0.067 67.7); /* #5e3f1b */
  --vandyke: oklch(33.5% 0.045 53.2); /* #493020 */

  /* 10 % */
  --ink: oklch(23% 0.01 294.8); /* #1d1c21 */
  --ink-soft: oklch(33.6% 0.007 308.2); /* #38363a */

  /* accent, inside the 10 % */
  --blush: oklch(84.5% 0.062 8.4); /* #f1bcc4 */
  --blush-deep: oklch(81.8% 0.044 0.1); /* #ddb8c2 */
  --on-blush: oklch(23% 0.01 294.8); /* ink, in both themes */

  /* semantic (exempt from 60/30/10) */
  --danger: oklch(46% 0.171 22.5); /* #a21727 */

  /* overlays (not text, not in the palette test) */
  --scrim: oklch(23% 0.01 294.8 / 0.4);

  /* roles */
  --fg-body: var(--sepia);
  --fg-muted: var(--sepia-muted);
  --fg-strong: var(--ink);
  --on-action: var(--paper);
  --shadow-tint: 73 48 32;

  /* type families */
  --font-display: "Fraunces Variable", Georgia, serif;
  --font-ui: "Figtree Variable", system-ui, sans-serif;
  --font-read: "Literata Variable", Georgia, serif;

  /* type scale */
  --size-caption: 0.75rem;
  --size-small: 0.875rem;
  --size-body: 1rem;
  --size-reading: 1.1875rem;
  --size-heading: 1.375rem;
  --size-title: 2rem;
  --size-display: clamp(2.25rem, 1.5rem + 3vw, 3rem);
  --leading-reading: 1.7;

  /* shape */
  --radius-control: 12px;
  --radius-card: 16px;
  --radius-window: 20px;

  /* motion */
  --ease-out: cubic-bezier(0.32, 0.72, 0, 1);
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 320ms;

  color-scheme: light;
}

/* Lamplight (dark): 60 % night ink, 30 % deep sepia, 10 % paper accent. */
:root[data-theme="dark"] {
  --paper: oklch(21.6% 0.007 67.4); /* #1c1916 */
  --page: oklch(26% 0.019 59.7); /* #2b221b */
  --sepia-wash: oklch(30.6% 0.028 59.6); /* #3a2c21 */
  --sepia-line: oklch(36.2% 0.031 60.7); /* #4a3a2d */
  --sepia-muted: oklch(88.1% 0.058 78.8); /* #edd4ad */
  --sepia: oklch(93.8% 0.02 74.7); /* #f3e9dc */
  --vandyke: oklch(93.8% 0.02 74.7);
  --ink: oklch(93.8% 0.02 74.7);
  --ink-soft: oklch(86.5% 0.033 67.4);
  --danger: oklch(70.5% 0.171 22.5);
  --scrim: oklch(0% 0 0 / 0.6);
  --shadow-tint: 0 0 0;
  color-scheme: dark;
}
```

- [ ] **Step 4: Map the new tokens in `apps/web/src/index.css`**

In the `@theme inline` block, add these lines after `--color-danger: var(--danger);`:

```css
--color-on-blush: var(--on-blush);
--color-scrim: var(--scrim);
--text-caption: var(--size-caption);
--text-small: var(--size-small);
--text-body: var(--size-body);
--text-reading: var(--size-reading);
--text-reading--line-height: var(--leading-reading);
--text-heading: var(--size-heading);
--text-title: var(--size-title);
--text-display: var(--size-display);
```

Then change `color: var(--text-body);` in the `html` rule to `color: var(--fg-body);`, and in `::selection` change `color: var(--ink);` to `color: var(--on-blush);`.

- [ ] **Step 5: Run all checks**

Run: `pnpm --filter @ptp/ui test && pnpm --filter @ptp/web test && pnpm --filter @ptp/web build`
Expected: all pass; the web build succeeds.

- [ ] **Step 6: Commit**

```bash
git add packages/ui/src apps/web/src/index.css
git commit -m "Move tokens to OKLCH, add the type scale and a sync test"
```

---

### Task 5: Icon wrapper

**Files:** create `packages/ui/src/Icon.tsx`, `packages/ui/src/Icon.test.tsx`.

- [ ] **Step 1: Write the failing test**

`packages/ui/src/Icon.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { Books } from "@phosphor-icons/react";
import { describe, expect, it } from "vitest";
import { Icon } from "./Icon";

describe("Icon", () => {
  it("is hidden from screen readers by default and 20px", () => {
    const { container } = render(<Icon icon={Books} />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("width", "20");
  });

  it("becomes a labelled image when given a label", () => {
    render(<Icon icon={Books} label="Library" />);
    expect(screen.getByRole("img", { name: "Library" })).toBeInTheDocument();
  });

  it.each([
    ["sm", "16"],
    ["md", "20"],
    ["lg", "24"],
  ] as const)("size %s is %spx", (size, px) => {
    const { container } = render(<Icon icon={Books} size={size} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", px);
  });
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `pnpm --filter @ptp/ui test`
Expected: FAIL, cannot resolve `./Icon`.

- [ ] **Step 3: Implement**

`packages/ui/src/Icon.tsx`:

```tsx
import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";

const SIZES = { sm: 16, md: 20, lg: 24 } as const;
export type IconSize = keyof typeof SIZES;

export interface IconProps {
  icon: PhosphorIcon;
  size?: IconSize;
  weight?: IconWeight;
  /** Give a label only when the icon carries meaning on its own. */
  label?: string;
  className?: string;
}

/** The one way to draw an icon in Pen to Paper: consistent sizes and accessible by default. */
export function Icon({
  icon: Glyph,
  size = "md",
  weight = "regular",
  label,
  className,
}: IconProps) {
  const px = SIZES[size];
  if (label) {
    return <Glyph size={px} weight={weight} className={className} role="img" aria-label={label} />;
  }
  return (
    <Glyph size={px} weight={weight} className={className} aria-hidden="true" focusable="false" />
  );
}
```

- [ ] **Step 4: Run the tests**

Run: `pnpm --filter @ptp/ui test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/Icon.tsx packages/ui/src/Icon.test.tsx
git commit -m "Add the Icon wrapper"
```

---

### Task 6: Viewport helper, media query and sidebar hooks

**Files:** create `apps/web/src/test/viewport.ts`, `apps/web/src/hooks/useMediaQuery.ts`, `apps/web/src/hooks/useSidebar.ts`, `apps/web/src/hooks/hooks.test.ts`; modify `apps/web/src/test-setup.ts`.

- [ ] **Step 1: Add the test viewport helper**

`apps/web/src/test/viewport.ts`:

```ts
/** jsdom has no matchMedia. This stub answers min-width and max-width queries for a given width. */
export function setViewportWidth(width: number) {
  window.matchMedia = ((query: string) => {
    const min = /\(min-width:\s*(\d+)px\)/.exec(query);
    const max = /\(max-width:\s*(\d+)px\)/.exec(query);
    const matches = min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false;
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  }) as typeof window.matchMedia;
}
```

Replace `apps/web/src/test-setup.ts` with:

```ts
import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import { setViewportWidth } from "./test/viewport";

beforeEach(() => {
  setViewportWidth(1280);
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
```

- [ ] **Step 2: Write the failing hook tests**

`apps/web/src/hooks/hooks.test.ts`:

```ts
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setViewportWidth } from "../test/viewport";
import { useMediaQuery, WIDE } from "./useMediaQuery";
import { useSidebar } from "./useSidebar";

describe("useMediaQuery", () => {
  it("is true at laptop width and false on a phone", () => {
    expect(renderHook(() => useMediaQuery(WIDE)).result.current).toBe(true);
    setViewportWidth(390);
    expect(renderHook(() => useMediaQuery(WIDE)).result.current).toBe(false);
  });
});

describe("useSidebar", () => {
  it("starts open, toggles and remembers the choice", () => {
    const first = renderHook(() => useSidebar());
    expect(first.result.current.open).toBe(true);
    act(() => first.result.current.toggle());
    expect(first.result.current.open).toBe(false);
    expect(renderHook(() => useSidebar()).result.current.open).toBe(false);
  });
});
```

- [ ] **Step 3: Run and see it fail**

Run: `pnpm --filter @ptp/web test`
Expected: FAIL, cannot resolve `./useMediaQuery`.

- [ ] **Step 4: Implement the hooks**

`apps/web/src/hooks/useMediaQuery.ts`:

```ts
import { useSyncExternalStore } from "react";

/** Tablet and up: sidebar and dock. Below this: the phone tab bar. */
export const WIDE = "(min-width: 768px)";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
```

`apps/web/src/hooks/useSidebar.ts`:

```ts
import { useCallback, useEffect, useState } from "react";

const KEY = "ptp-sidebar";

function initial(): boolean {
  try {
    return localStorage.getItem(KEY) !== "closed";
  } catch {
    return true;
  }
}

/** Sidebar open or closed, remembered on this device. */
export function useSidebar() {
  const [open, setOpen] = useState(initial);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, open ? "open" : "closed");
    } catch {
      // Storage can be blocked; the sidebar still works for this visit.
    }
  }, [open]);

  const toggle = useCallback(() => setOpen((v) => !v), []);
  return { open, toggle };
}
```

- [ ] **Step 5: Run the tests**

Run: `pnpm --filter @ptp/web test`
Expected: PASS, including the existing 29 tests.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/test apps/web/src/test-setup.ts apps/web/src/hooks
git commit -m "Add media query and sidebar hooks with a test viewport helper"
```

---

### Task 7: Sheet primitive

**Files:** create `apps/web/src/shell/Sheet.tsx`, `apps/web/src/shell/shell.test.tsx`; rewrite `apps/web/src/components/ShortcutSheet.tsx`.

- [ ] **Step 1: Write the failing test**

`apps/web/src/shell/shell.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { setViewportWidth } from "../test/viewport";
import { Sheet } from "./Sheet";

function SheetHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Example">
        <button type="button">First</button>
        <button type="button">Last</button>
      </Sheet>
    </>
  );
}

describe("Sheet", () => {
  it("opens as a labelled dialog and focuses its first control", () => {
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    const dialog = screen.getByRole("dialog", { name: "Example" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Close example" })).toHaveFocus();
  });

  it("keeps Tab inside the dialog", () => {
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    const last = screen.getByText("Last");
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(screen.getByRole("button", { name: "Close example" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the opener", async () => {
    render(<SheetHarness />);
    const opener = screen.getByText("Open");
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it("slides up from the bottom on a phone", () => {
    setViewportWidth(390);
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog").className).toContain("rounded-t-window");
  });
});
```

- [ ] **Step 2: Run and see it fail**

Run: `pnpm --filter @ptp/web test`
Expected: FAIL, cannot resolve `./Sheet`.

- [ ] **Step 3: Implement `apps/web/src/shell/Sheet.tsx`**

```tsx
import { X } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useMediaQuery, WIDE } from "../hooks/useMediaQuery";

const FOCUSABLE =
  'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}

/** The one dialog: a centred card from 768px up, a bottom sheet on phones. */
export function Sheet({ open, onClose, title, description, children }: SheetProps) {
  const wide = useMediaQuery(WIDE);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => returnTo.current?.focus?.();
  }, [open]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 z-50 flex bg-scrim ${wide ? "items-center justify-center p-4" : "items-end"}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onKeyDown}
            className={`thin-scroll w-full overflow-y-auto border border-sepia-line bg-page shadow-window ${
              wide
                ? "max-h-[85dvh] max-w-lg rounded-window p-6"
                : "max-h-[90dvh] rounded-t-window px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            }`}
            initial={wide ? { opacity: 0, scale: 0.96, y: 8 } : { y: "100%" }}
            animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.98 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
          >
            {!wide && (
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-sepia-line"
              />
            )}
            <div className="mb-1 flex items-start justify-between gap-4">
              <h2 id={titleId} className="font-heading text-heading font-semibold italic text-ink">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title.toLowerCase()}`}
                className="grid size-9 shrink-0 place-items-center rounded-control text-sepia hover:bg-sepia-wash"
              >
                <Icon icon={X} />
              </button>
            </div>
            {description && <p className="mb-5 text-small text-sepia-muted">{description}</p>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

- [ ] **Step 4: Move the shortcut sheet onto `Sheet`**

Replace `apps/web/src/components/ShortcutSheet.tsx` with:

```tsx
import { formatCombo, isMacPlatform, type Shortcut, type ShortcutGroup } from "../lib/shortcuts";
import { Sheet } from "../shell/Sheet";

const GROUPS: ShortcutGroup[] = ["General", "Navigate", "Writing"];

interface Props {
  open: boolean;
  onClose: () => void;
  shortcuts: readonly Shortcut[];
}

export function ShortcutSheet({ open, onClose, shortcuts }: Props) {
  const mac = isMacPlatform();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Keyboard shortcuts"
      description="Copy, cut, paste, select all, undo, redo and find always work the way you expect. Nothing here changes them."
    >
      {GROUPS.map((group) => {
        const items = shortcuts.filter((s) => s.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group} className="mb-5 last:mb-0">
            <h3 className="mb-2 text-caption font-semibold uppercase tracking-wide text-sepia-muted">
              {group}
            </h3>
            <ul className="divide-y divide-sepia-line/70">
              {items.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4 py-2">
                  <span className="text-small text-sepia">
                    {s.label}
                    {!s.run && <span className="ml-2 text-caption text-sepia-muted">soon</span>}
                  </span>
                  <span className="flex shrink-0 gap-1">
                    {formatCombo(s.keys, mac).map((k) => (
                      <kbd
                        key={k}
                        className="min-w-6 rounded-md border border-sepia-line bg-paper px-1.5 py-0.5 text-center font-sans text-caption font-medium text-ink"
                      >
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Sheet>
  );
}
```

- [ ] **Step 5: Run the tests**

Run: `pnpm --filter @ptp/web test`
Expected: PASS, including the existing App shortcut tests.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/shell apps/web/src/components/ShortcutSheet.tsx
git commit -m "Add the Sheet dialog primitive and move the shortcut sheet onto it"
```

---

### Task 8: Sidebar, dock and tab bar

**Files:** create `apps/web/src/shell/nav.ts`, `Sidebar.tsx`, `Dock.tsx`, `TabBar.tsx`; add tests to `apps/web/src/shell/shell.test.tsx`.

- [ ] **Step 1: Write the failing tests**

Append to `apps/web/src/shell/shell.test.tsx`, merging imports with the ones at the top (add `within` to the Testing Library import and `vi` to the Vitest import):

```tsx
import { MemoryRouter } from "react-router";
import { Dock } from "./Dock";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

describe("Sidebar", () => {
  it("links the four sections and marks the current one", () => {
    render(
      <MemoryRouter initialEntries={["/poems"]}>
        <Sidebar />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Studio" });
    for (const name of ["Library", "Poems", "Creative Box", "Reading Room"]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Poems" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("Dock", () => {
  const props = () => ({
    theme: "light" as const,
    sidebarOpen: true,
    onToggleSidebar: vi.fn(),
    onToggleTheme: vi.fn(),
    onShowShortcuts: vi.fn(),
  });

  it("runs its actions", () => {
    const p = props();
    render(<Dock {...p} />);
    fireEvent.click(screen.getByRole("button", { name: "Show or hide the sidebar" }));
    fireEvent.click(screen.getByRole("button", { name: "Switch to Lamplight (dark)" }));
    fireEvent.click(screen.getByRole("button", { name: "Keyboard shortcuts" }));
    expect(p.onToggleSidebar).toHaveBeenCalledOnce();
    expect(p.onToggleTheme).toHaveBeenCalledOnce();
    expect(p.onShowShortcuts).toHaveBeenCalledOnce();
  });

  it("marks New and Search as coming soon", () => {
    render(<Dock {...props()} />);
    expect(screen.getByRole("button", { name: "New (coming soon)" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "Search (coming soon)" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("TabBar", () => {
  it("shows the four sections and opens More", () => {
    const onMore = vi.fn();
    render(
      <MemoryRouter initialEntries={["/library"]}>
        <TabBar onMore={onMore} />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Sections" });
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
    expect(within(nav).getByRole("link", { name: "Library" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    fireEvent.click(within(nav).getByRole("button", { name: "More" }));
    expect(onMore).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run and see it fail**

Run: `pnpm --filter @ptp/web test`
Expected: FAIL, cannot resolve `./Dock`.

- [ ] **Step 3: Implement**

`apps/web/src/shell/nav.ts`:

```ts
import { Archive, Armchair, Books, Feather, type Icon } from "@phosphor-icons/react";

export interface Section {
  to: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short: string;
  icon: Icon;
}

export const SECTIONS: readonly Section[] = [
  { to: "/library", label: "Library", short: "Library", icon: Books },
  { to: "/poems", label: "Poems", short: "Poems", icon: Feather },
  { to: "/ideas", label: "Creative Box", short: "Ideas", icon: Archive },
  { to: "/reading-room", label: "Reading Room", short: "Reading", icon: Armchair },
];
```

`apps/web/src/shell/Sidebar.tsx`:

```tsx
import { Icon } from "@ptp/ui/Icon";
import { NavLink } from "react-router";
import { NibMark } from "../components/NibMark";
import { SECTIONS } from "./nav";

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-sepia-line bg-sepia-wash/70 px-4 py-6">
      <NavLink to="/" className="mb-8 flex items-center gap-2.5 rounded-control px-2 py-1 text-ink">
        <NibMark className="size-8 shrink-0" />
        <span className="font-heading text-heading font-semibold italic">Pen to Paper</span>
      </NavLink>
      <nav aria-label="Studio">
        <ul className="space-y-1">
          {SECTIONS.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-control px-3 py-2 text-small font-medium ${
                    isActive ? "bg-page text-ink shadow-card" : "text-sepia hover:bg-page/60"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon icon={icon} weight={isActive ? "fill" : "regular"} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
```

`apps/web/src/shell/Dock.tsx`:

```tsx
import { Keyboard, MagnifyingGlass, Moon, Plus, SidebarSimple, Sun } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { Theme } from "../hooks/useTheme";

interface DockButtonProps {
  label: string;
  onClick?: () => void;
  soon?: boolean;
  pressed?: boolean;
  children: ReactNode;
}

function DockButton({ label, onClick, soon, pressed, children }: DockButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={soon ? `${label} (coming soon)` : label}
      aria-pressed={pressed}
      aria-disabled={soon || undefined}
      title={soon ? `${label}, coming soon` : label}
      onClick={soon ? undefined : onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 500, damping: 32 }}
      className={`grid size-11 place-items-center rounded-control text-sepia hover:bg-sepia-wash ${
        soon ? "cursor-default opacity-55" : ""
      }`}
    >
      {children}
    </motion.button>
  );
}

interface DockProps {
  theme: Theme;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  onShowShortcuts: () => void;
}

export function Dock({
  theme,
  sidebarOpen,
  onToggleSidebar,
  onToggleTheme,
  onShowShortcuts,
}: DockProps) {
  return (
    <nav
      aria-label="Quick actions"
      className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-window border border-sepia-line bg-page p-1.5 shadow-window"
    >
      <DockButton label="Show or hide the sidebar" pressed={sidebarOpen} onClick={onToggleSidebar}>
        <Icon icon={SidebarSimple} size="lg" />
      </DockButton>
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-sepia-line" />
      <DockButton label="New" soon>
        <Icon icon={Plus} size="lg" />
      </DockButton>
      <DockButton label="Search" soon>
        <Icon icon={MagnifyingGlass} size="lg" />
      </DockButton>
      <DockButton
        label={theme === "dark" ? "Switch to Paper (light)" : "Switch to Lamplight (dark)"}
        onClick={onToggleTheme}
      >
        <Icon icon={theme === "dark" ? Sun : Moon} size="lg" />
      </DockButton>
      <DockButton label="Keyboard shortcuts" onClick={onShowShortcuts}>
        <Icon icon={Keyboard} size="lg" />
      </DockButton>
    </nav>
  );
}
```

`apps/web/src/shell/TabBar.tsx`:

```tsx
import { DotsThree } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { NavLink } from "react-router";
import { SECTIONS } from "./nav";

const ITEM = "flex w-full flex-col items-center gap-0.5 py-2 text-caption font-medium";

export function TabBar({ onMore }: { onMore: () => void }) {
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sepia-line bg-page pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5">
        {SECTIONS.map(({ to, label, short, icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              aria-label={label}
              className={({ isActive }) => `${ITEM} ${isActive ? "text-ink" : "text-sepia-muted"}`}
            >
              {({ isActive }) => (
                <>
                  <Icon icon={icon} size="lg" weight={isActive ? "fill" : "regular"} />
                  {short}
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li>
          <button type="button" onClick={onMore} className={`${ITEM} text-sepia-muted`}>
            <Icon icon={DotsThree} size="lg" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
```

- [ ] **Step 4: Run the tests**

Run: `pnpm --filter @ptp/web test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/shell
git commit -m "Add sidebar, dock and phone tab bar"
```

---

### Task 9: AppShell, pages and routes

**Files:** create `apps/web/src/shell/AppShell.tsx`, `apps/web/src/pages/StudioProgress.tsx`, `SectionPage.tsx`, `NotFound.tsx`; rewrite `apps/web/src/App.tsx`; modify `apps/web/src/App.test.tsx`, `apps/web/src/main.tsx`.

- [ ] **Step 1: Write the failing shell tests**

Append to `apps/web/src/shell/shell.test.tsx` (merge imports with the top of the file):

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "../App";

function renderAppAt(path: string, width = 1280) {
  setViewportWidth(width);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new TypeError("offline"))),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AppShell", () => {
  it("shows the sidebar and dock on a laptop", () => {
    renderAppAt("/library");
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Quick actions" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Sections" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Library" })).toBeInTheDocument();
  });

  it("shows the tab bar and no sidebar on a phone", () => {
    renderAppAt("/poems", 390);
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Quick actions" })).not.toBeInTheDocument();
  });

  it("hides and restores the sidebar with the dock button and Ctrl+\\", () => {
    renderAppAt("/library");
    fireEvent.click(screen.getByRole("button", { name: "Show or hide the sidebar" }));
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "\\", ctrlKey: true });
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
  });

  it("opens More on a phone with theme and shortcuts", () => {
    renderAppAt("/library", 390);
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    const more = screen.getByRole("dialog", { name: "More" });
    expect(within(more).getByRole("button", { name: /Switch to/ })).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Keyboard shortcuts" })).toBeInTheDocument();
  });

  it("returns focus to the dock after closing the shortcuts sheet", async () => {
    renderAppAt("/library");
    const button = screen.getByRole("button", { name: "Keyboard shortcuts" });
    button.focus();
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Keyboard shortcuts" }), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });

  it("shows a not-found view for unknown paths", () => {
    renderAppAt("/nowhere");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the studio" })).toHaveAttribute("href", "/");
  });
});
```

- [ ] **Step 2: Run and see it fail**

Run: `pnpm --filter @ptp/web test`
Expected: FAIL. `App` has no routes, so there is no "Studio" navigation and no "Library" heading.

- [ ] **Step 3: Create the pages**

`apps/web/src/pages/SectionPage.tsx`:

```tsx
import { motion } from "motion/react";

interface SectionPageProps {
  title: string;
  blurb: string;
}

/** Placeholder for a studio section until its phase builds it. */
export function SectionPage({ title, blurb }: SectionPageProps) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-xl text-body leading-relaxed text-sepia">{blurb}</p>
      <p className="mt-2 text-small text-sepia-muted">Coming in a later phase.</p>
    </motion.section>
  );
}
```

`apps/web/src/pages/NotFound.tsx`:

```tsx
import { Link } from "react-router";

export function NotFound() {
  return (
    <section>
      <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
        Page not found
      </h1>
      <p className="mt-3 max-w-xl text-body text-sepia">
        This page isn&apos;t in the studio. It may have moved, or the link has a typo.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-control bg-ink px-4 py-2 text-small font-medium text-paper hover:bg-ink-soft"
      >
        Go to the studio
      </Link>
    </section>
  );
}
```

`apps/web/src/pages/StudioProgress.tsx` (the old `App.tsx` page body, without the toolbar buttons that are now in the dock):

```tsx
import { motion } from "motion/react";
import { HealthCard } from "../components/HealthCard";
import { NibMark } from "../components/NibMark";
import { PaletteCard } from "../components/PaletteCard";
import { PortsCard } from "../components/PortsCard";
import { RoadmapCard } from "../components/RoadmapCard";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export function StudioProgress() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.header
        variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
        className="mb-8 flex items-start gap-4"
      >
        <NibMark className="size-14 shrink-0 text-ink sm:size-16" title="Pen to Paper nib" />
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
            Pen to Paper
          </h1>
          <p className="mt-2 max-w-xl text-body leading-relaxed text-sepia">
            Your writing studio and little library is being built. This page shows how far along it
            is, and checks that everything is talking to everything else.
          </p>
        </div>
      </motion.header>
      <div className="grid gap-5 lg:grid-cols-2">
        <HealthCard />
        <PortsCard />
        <PaletteCard />
        <RoadmapCard />
      </div>
    </motion.div>
  );
}
```

- [ ] **Step 4: Create `apps/web/src/shell/AppShell.tsx`**

```tsx
import { Keyboard, Moon, Sun } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { MotionConfig } from "motion/react";
import { useMemo, useState } from "react";
import { Outlet } from "react-router";
import { ShortcutSheet } from "../components/ShortcutSheet";
import { useMediaQuery, WIDE } from "../hooks/useMediaQuery";
import { useShortcuts } from "../hooks/useShortcuts";
import { useSidebar } from "../hooks/useSidebar";
import { useTheme } from "../hooks/useTheme";
import type { Shortcut } from "../lib/shortcuts";
import { Dock } from "./Dock";
import { Sheet } from "./Sheet";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

const ROW =
  "flex w-full items-center gap-3 rounded-control px-3 py-3 text-left text-body text-sepia hover:bg-sepia-wash";

export function AppShell() {
  const { theme, toggle: toggleTheme } = useTheme();
  const sidebar = useSidebar();
  const wide = useMediaQuery(WIDE);
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        id: "help",
        keys: "?",
        label: "Show keyboard shortcuts",
        group: "General",
        run: () => setHelpOpen(true),
      },
      {
        id: "help-mod",
        keys: "mod+/",
        label: "Show keyboard shortcuts",
        group: "General",
        allowInEditable: true,
        run: () => setHelpOpen(true),
      },
      {
        id: "theme",
        keys: "mod+.",
        label: "Switch between Paper and Lamplight",
        group: "General",
        allowInEditable: true,
        run: toggleTheme,
      },
      {
        id: "sidebar",
        keys: "mod+\\",
        label: "Show or hide the sidebar",
        group: "Navigate",
        allowInEditable: true,
        run: sidebar.toggle,
      },
      { id: "search", keys: "mod+k", label: "Search your library", group: "Navigate" },
      { id: "new", keys: "alt+n", label: "New idea, poem or chapter", group: "Writing" },
      { id: "save", keys: "mod+s", label: "Save now", group: "Writing" },
      { id: "next", keys: "mod+enter", label: "Start the next chapter", group: "Writing" },
    ],
    [toggleTheme, sidebar.toggle],
  );
  useShortcuts(shortcuts);

  return (
    <MotionConfig reducedMotion="user">
      <div className="desk flex min-h-dvh">
        {wide && sidebar.open && <Sidebar />}
        <main className="min-w-0 flex-1 px-5 pt-8 pb-32 md:px-10 md:pt-12">
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>

      {wide ? (
        <Dock
          theme={theme}
          sidebarOpen={sidebar.open}
          onToggleSidebar={sidebar.toggle}
          onToggleTheme={toggleTheme}
          onShowShortcuts={() => setHelpOpen(true)}
        />
      ) : (
        <TabBar onMore={() => setMoreOpen(true)} />
      )}

      <ShortcutSheet open={helpOpen} onClose={() => setHelpOpen(false)} shortcuts={shortcuts} />

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <div className="grid gap-1">
          <button type="button" onClick={toggleTheme} className={ROW}>
            <Icon icon={theme === "dark" ? Sun : Moon} />
            {theme === "dark" ? "Switch to Paper (light)" : "Switch to Lamplight (dark)"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setHelpOpen(true);
            }}
            className={ROW}
          >
            <Icon icon={Keyboard} />
            Keyboard shortcuts
          </button>
        </div>
      </Sheet>
    </MotionConfig>
  );
}
```

Prettier will wrap the long shortcut lines; that is expected.

- [ ] **Step 5: Rewrite `apps/web/src/App.tsx`**

```tsx
import { Route, Routes } from "react-router";
import { NotFound } from "./pages/NotFound";
import { SectionPage } from "./pages/SectionPage";
import { StudioProgress } from "./pages/StudioProgress";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<StudioProgress />} />
        <Route
          path="library"
          element={
            <SectionPage
              title="Library"
              blurb="Your novels will live on this shelf, covers facing out."
            />
          }
        />
        <Route
          path="poems"
          element={
            <SectionPage
              title="Poems"
              blurb="Poems sorted by genre, each with its own background."
            />
          }
        />
        <Route
          path="ideas"
          element={
            <SectionPage
              title="Creative Box"
              blurb="Ideas, plots and summaries, kept until you need them."
            />
          }
        />
        <Route
          path="reading-room"
          element={
            <SectionPage
              title="Reading Room"
              blurb="Where readers will find your published work."
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
```

- [ ] **Step 6: Wire the router**

In `apps/web/src/main.tsx`, add `import { BrowserRouter } from "react-router";` and wrap `<App />` so the render tree reads:

```tsx
<StrictMode>
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>
</StrictMode>
```

In `apps/web/src/App.test.tsx`, add `import { MemoryRouter } from "react-router";` and change `renderApp` to:

```tsx
function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
```

- [ ] **Step 7: Run every check**

Run: `pnpm exec prettier --write apps/web/src packages/ui/src && pnpm lint && pnpm typecheck && pnpm test && pnpm build`
Expected: all pass. Web tests include the previous 29 plus the new hook, sheet and shell tests.

- [ ] **Step 8: Commit**

```bash
git add apps/web/src
git commit -m "Add the app shell with routes for the studio sections"
```

---

### Task 10: Verify in the browser and update the docs

**Files:** modify `docs/PROJECT_LOG.md`, `docs/DESIGN_SYSTEM.md`.

- [ ] **Step 1: Check the running app**

With `pnpm dev` running, open `http://localhost:7800` in the browser pane and check each of these at 390, 768 and 1280 widths, in Paper and in Lamplight:

- 1280 and 768: sidebar with the four sections and the brand link; dock floating at the bottom centre; nothing hidden behind the dock.
- 390: no sidebar or dock; tab bar at the bottom with Library, Poems, Ideas, Reading and More; More opens a bottom sheet.
- Every section link loads its placeholder page; `/nowhere` shows "Page not found".
- Ctrl+\ hides and shows the sidebar; `?` opens the shortcuts sheet; Escape closes it.
- Text is readable on every surface in both themes.

Then emulate reduced motion (DevTools rendering panel, "prefers-reduced-motion: reduce") and confirm the dock hover lift and the sheet slide no longer move.

- [ ] **Step 2: Fix anything found**

For any failure, use the systematic-debugging skill, add a test that reproduces it, fix it and rerun `pnpm test`.

- [ ] **Step 3: Update the docs**

Append to `docs/DESIGN_SYSTEM.md`:

```markdown
## Phase 1a additions (2026-12-17)

- Colours are OKLCH. `packages/ui/src/palette.ts` is the source of truth, and `palette.test.ts` checks AA contrast in both themes and that `tokens.css` matches.
- `--sepia-muted` is now `oklch(51.4% 0.062 66)` (`#806040`), so secondary text reaches 4.6:1 on the sidebar wash.
- Lamplight has its own `--danger`, `oklch(70.5% 0.171 22.5)`, because the Paper red is unreadable on dark surfaces.
- `--on-blush` is the text colour on blush and stays ink in both themes.
- Type scale: `text-caption` 12, `text-small` 14, `text-body` 16, `text-reading` 19 (Literata, 1.7), `text-heading` 22, `text-title` 32, `text-display` 36 to 48.
- Icons go through `<Icon>` from `@ptp/ui/Icon` (16, 20 or 24px; hidden from screen readers unless labelled).
- Shell: sidebar and dock from 768px; tab bar below. Dialogs use `Sheet`.
```

Append a session entry to `docs/PROJECT_LOG.md` in the house format (what, how, where, why, challenges, solutions tried, solution chosen, next steps), naming this plan and its spec.

- [ ] **Step 4: Commit and push**

```bash
git add docs
git commit -m "Log Phase 1a and document the token changes"
git push
```

Expected: CI and the Vercel deploy both pass.
