# Phase 1a — Foundations and shell: design

Status: approved in brainstorming on 2026-12-17. Part of Phase 1, which is split into 1a (this), 1b (Motion Lab) and 1c (brand and landing). See D-010 and D-011.

## Goal

Give every later screen the same colours, type, icons and frame, so nothing in 1b or 1c invents its own.

## 1. Tokens (`packages/ui/src/tokens.css`)

- Every colour is written as `oklch(L C h)` with its hex in a trailing comment.
- Values (light, "Paper"):

| Token           | OKLCH (approx.)              | Hex             | Role                                          |
| --------------- | ---------------------------- | --------------- | --------------------------------------------- |
| `--paper`       | L97 C0.014 h74               | `#FCF5EC`       | 60 %: desk, canvas                            |
| `--page`        | L100 C0                      | `#FFFFFF`       | 60 %: writing sheet, cards                    |
| `--sepia-wash`  | L93 C0.024 h59               | `#F4E4D8`       | 30 %: sidebar, dock, chips                    |
| `--sepia-line`  | L87 C0.033 h67               | `#E2CFBC`       | 30 %: hairlines (decorative only, never text) |
| `--sepia-muted` | L51, chroma and hue as today | about `#7C5C3C` | secondary text                                |
| `--sepia`       | L40 C0.067 h68               | `#5E3F1B`       | body text, icons                              |
| `--vandyke`     | L33 C0.045 h53               | `#493020`       | strong sepia text                             |
| `--ink`         | L23 C0.010 h295              | `#1D1C21`       | 10 %: headings, primary buttons               |
| `--blush`       | L84 C0.062 h8                | `#F1BCC4`       | accent, 2 % of any screen at most             |
| `--danger`      | L46 C0.171 h22               | `#A21727`       | errors (exempt from 60/30/10)                 |

- Dark ("Lamplight") keeps today's values under `[data-theme="dark"]`, converted to OKLCH the same way.
- **Contrast rule (tested):** body and secondary text pairs must reach 4.5:1 and large headings 3:1, in both themes. Pairs under test: sepia, sepia-muted, vandyke and ink on paper, page and sepia-wash; ink on blush; paper text on ink buttons; the Lamplight text and secondary-text colours on its three surfaces.
- `--sepia-muted` is chosen as the lightest value that passes 4.5:1 on `--sepia-wash`. The test fixes it; the hex above is a guide.

## 2. Typography

- Families: Fraunces (titles, italic for display), Figtree (interface), Literata (reading and writing surfaces). Already installed via Fontsource.
- Scale tokens, used everywhere instead of one-off sizes: `--text-caption` 12px, `--text-small` 14px, `--text-body` 16px, `--text-reading` 19px (Literata, line height 1.7), `--text-heading` 22px, `--text-title` 32px, `--text-display` 48px (fluid down to 36px on phones).
- Exposed to Tailwind through `@theme inline` like the colours.

## 3. Icon wrapper (`packages/ui/src/Icon.tsx`)

- `<Icon icon={Books} size="sm|md|lg" weight? label? />`. Sizes 16, 20 and 24px; default weight `regular`.
- Without `label`, the icon is `aria-hidden`. With `label`, it gets `role="img"` and `aria-label`.
- All app code imports icons through this wrapper.

## 4. Shell (option B, D-011)

All shell parts live in `apps/web/src/shell/`.

- **`AppShell`**: owns layout, the sidebar open state, the theme and the shortcut registry. It replaces the ad hoc layout in `App.tsx`.
- **`Sidebar`** (768px and up): Library, Poems, Creative Box, Reading Room as router links with an active state. It collapses with Ctrl+\ and the dock button, and the choice is remembered on the device.
- **`Dock`** (768px and up): floats at the bottom centre. Buttons: New (disabled feel, "soon"), Search (soon), Theme, Shortcuts. Each has a label tooltip and a visible focus ring. The hover lift uses a spring and is off under reduced motion.
- **`TabBar`** (below 768px): fixed to the bottom with the four sections and "More". "More" opens a Sheet holding Theme and Shortcuts. It respects the safe-area inset.
- **`Sheet`**: one dialog primitive. Centred card from 768px up, bottom sheet below. It traps focus, closes on Escape and on a backdrop click, returns focus on close, and sets `aria-modal`. The shortcut sheet moves onto it.
- **Routes** (react-router): `/` (the current progress page, until 1c replaces it), `/library`, `/poems`, `/ideas`, `/reading-room` as placeholder pages with a heading and one line of copy. Unknown paths show a small "page not found" view.
- No window chrome (D-009).

## 5. Data flow and errors

- No new data. Theme and sidebar state live in `localStorage`, and a failing storage call falls back silently.
- The health card stays on `/` and keeps its offline and degraded states.

## 6. Testing

- `packages/ui`: contrast test over the pairs in section 1 (both themes); Icon wrapper tests.
- `apps/web`: shell tests for sidebar links and active state, sidebar toggle by button and shortcut, dock and tab-bar switch at the 768px breakpoint (via a `matchMedia` stub), Sheet focus trap, Escape and focus return, routes and the not-found view, and the existing shortcut tests.
- Browser checks at 390, 768 and 1280 widths in Paper and Lamplight, plus a reduced-motion pass, before the work is called done.

## Out of scope for 1a

The ten motion components and Storybook (1b); logo, OG image, favicons and the landing page (1c); any saving or editing.
