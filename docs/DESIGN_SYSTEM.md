# Design System — "Ink, Sepia & Paper"

Source of truth for code: `packages/ui/src/tokens.css`. Keep this file in sync with it.
Full rationale, the 10 motion specs and the icon map are in `docs/MASTER_PROMPT.md`, Section 4.

## Palette provenance

From _A Dictionary of Color Combinations_, Vol. 1 (Sanzo Wada, Seigensha). Combinations used: **288** (Sepia + Black), **296** (Pale Raw Umber, Ochraceous Salmon, Sulphur Yellow, Slate Color), **113** (Seashell Pink + Vandyke Brown), **27** (Corinthian Pink + Slate Color), **169** (Corinthian Pink, Warm Gray, Pale Lemon Yellow).

## Core tokens (Paper theme)

| Token           | Dictionary colour     | Hex       | Share |
| --------------- | --------------------- | --------- | ----- |
| `--paper`       | White, warmed         | `#FCF5EC` | 60 %  |
| `--page`        | White                 | `#FFFFFF` | 60 %  |
| `--sepia-wash`  | Seashell Pink (light) | `#F4E4D8` | 30 %  |
| `--sepia-line`  | Ecru (light)          | `#E2CFBC` | 30 %  |
| `--sepia-muted` | Sepia family          | `#8A6A4A` | 30 %  |
| `--sepia`       | Sepia                 | `#5E3F1B` | 30 %  |
| `--vandyke`     | Vandyke Brown         | `#493020` | 30 %  |
| `--ink`         | Black                 | `#1D1C21` | 10 %  |
| `--ink-soft`    | Slate Color           | `#38363A` | 10 %  |
| `--blush`       | Corinthian Pink       | `#F1BCC4` | ≤ 2 % |
| `--blush-deep`  | Cameo Pink            | `#DDB8C2` | ≤ 2 % |

## Lamplight (dark) theme

Night ink `#1C1916` (60 %), deep sepia surfaces `#2B221B` / `#3A2C21` (30 %), paper `#F3E9DC` text and primary accent (10 %), Ivory Buff `#EDD4AD` secondary text, blush unchanged.

## Typography

Fraunces (display), Figtree (UI), Literata (manuscript and reader). Self-hosted via Fontsource.

## Status

Phase 0: tokens and fonts wired into the web app shell. Phase 1 re-verifies every value in OKLCH and checks contrast.

## Phase 1a additions (2026-12-17)

- Colours are OKLCH. `packages/ui/src/palette.ts` is the source of truth, and `palette.test.ts` checks AA contrast in both themes and that `tokens.css` matches.
- `--sepia-muted` is now `oklch(51.4% 0.062 66)` (`#806040`), so secondary text reaches 4.6:1 on the sidebar wash.
- Lamplight has its own `--danger`, `oklch(70.5% 0.171 22.5)`, because the Paper red is unreadable on dark surfaces.
- `--on-blush` is the text colour on blush and stays ink in both themes.
- Role variables are `--fg-body`, `--fg-muted` and `--fg-strong` (renamed from `--text-*` to stay clear of Tailwind's type-size namespace).
- Type scale: `text-caption` 12, `text-small` 14, `text-body` 16, `text-reading` 19 (Literata, 1.7), `text-heading` 22, `text-title` 32, `text-display` 36 to 48.
- Icons go through `<Icon>` from `@ptp/ui/Icon` (16, 20 or 24px; hidden from screen readers unless labelled).
- Shell: sidebar and dock from 768px; tab bar with a More sheet below. Every dialog uses `Sheet` (centred card from 768px, bottom sheet on phones).
