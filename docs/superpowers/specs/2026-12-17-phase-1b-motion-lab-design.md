# Phase 1b: Motion Lab design

Status: approved in brainstorming on 2026-12-17. Part of Phase 1 (1a shell done, 1b this, 1c brand and landing). Behaviour for each animation is fixed by `docs/MASTER_PROMPT.md` section 4.7; this spec records how it is built and tested.

## Goal

Ship the 10 signature animations as reusable, tested components with reduced-motion paths, show them in a Storybook "Motion Lab" on port 7806, and put three of them to work in the studio shell.

## Scope

In: the 10 components, shared spring and reduced-motion helpers, Storybook on 7806, tests, and wiring SquashToggle, the pill glide and SearchExpand into the shell.
Out: dock magnification, publishing Storybook to GitHub Pages (needs a repository setting), Storybook interaction tests, drag and drop (dnd-kit arrives with the shelf).

## Architecture

- Location: `packages/ui/src/motion/`, exported as `@ptp/ui/motion` (barrel `index.ts`). One file per component, one test per component, one story per component.
- Storybook 11 (the brief says 8; 8 does not support this repo's Vite 8) runs inside `packages/ui` with `@storybook/react-vite`. Script `pnpm storybook` serves on 7806. The package loads `tokens.css` and the Tailwind theme so stories look like the app.
- Only new runtime dependency: `@radix-ui/react-dropdown-menu` (OriginMenu).
- Shared: `springs.ts` (named springs `cute`, `snappy`, `gentle`), `useMotionPrefs.ts` (reduced motion via Motion's `useReducedMotion`; coarse pointer via `matchMedia("(pointer: coarse)")`). Only `transform`, `opacity`, `clip-path` and `filter` are animated.
- Colours only from the tokens; icons through `Icon`; no emojis.

## Components

| #   | Component                | Behaviour and accessibility (summary)                                                                                                                                                                                                                                                                                           |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `SquashToggle`           | `role="switch"`, `aria-checked`, Space and Enter. Knob scaleX 1.3 / scaleY 0.82 while travelling, settles with `cute`. Track fills ink.                                                                                                                                                                                         |
| 2   | `HoldToConfirm`          | Hold by pointer, Space or Enter for `duration` (default 1200 ms). Ink fills left to right, drains back if released early. On completion a check, `navigator.vibrate(12)` where supported, then `onConfirm`. Screen-reader hint text; a visually hidden "Confirm" button gives a two-step fallback for assistive tech and touch. |
| 3   | `Magnetic`               | Follows the cursor within `radius` (80) at `strength` (0.35); label at about 60 % for depth; springs home on leave. Off for coarse pointers and reduced motion.                                                                                                                                                                 |
| 4   | `PillTabs` + `GlidePill` | Shared `layoutId` ink pill glides with a slight squash on arrival; icon switches `regular` to `fill`. Roving tabindex, arrow keys, `aria-selected`. `GlidePill` is reused by the phone tab bar (links stay links).                                                                                                              |
| 5   | `SkeletonHandoff`        | Props `loading`, `skeleton`, `children`. Shimmer on the sepia wash; content cross-fades in with 30 ms stagger; `aria-busy`; "Warming the ink…" after 3 s. Reduced motion: no shimmer, instant swap.                                                                                                                             |
| 6   | `ProgressButton`         | Click handler returns a promise and may report progress. idle, pill, progress bar, check, back to idle after 1.2 s. On error: shake and "Retry". Live region announces progress and result.                                                                                                                                     |
| 7   | `OriginMenu`             | Radix dropdown; scales 0.96 to 1 with opacity from `--radix-dropdown-menu-content-transform-origin`, `snappy`. Radix keyboard model and typeahead.                                                                                                                                                                              |
| 8   | `SearchExpand`           | Combobox ARIA. Magnifier widens into a field; grouped results panel below with arrow-key navigation; Esc collapses; full-width sheet on phones. Results come from a prop; the shell passes none yet and shows "Nothing to search yet".                                                                                          |
| 9   | `useVelocityTilt()`      | rotateZ/rotateY = clamp(velocity x k, +-12 deg) through `gentle`, settles to 0 on release; shadow offset follows. Off under reduced motion.                                                                                                                                                                                     |
| 10  | `LiquidHeart`            | `aria-pressed`, label prop ("Love this poem"). Blush ink rises with a wobbling surface path, droplet splash, rolling counter; un-like drains. Reduced motion: instant fill.                                                                                                                                                     |

## Shell wiring

- Theme switch (dock and More sheet) becomes `SquashToggle`; visible label "Lamplight" keeps meaning clear.
- Phone tab bar uses `GlidePill` behind the active tab.
- Dock Search becomes `SearchExpand`; Ctrl/Cmd+K opens it (no longer "soon"); More sheet gains a Search row on phones.

## Testing

- RTL test per component: states, ARIA attributes, keyboard paths, and a reduced-motion test that takes the fallback path (matchMedia stub plus Motion's reduced-motion hook).
- Fake timers for hold duration, progress phases, the 3 s skeleton message and the 1.2 s return to idle.
- Updated shell tests for the three wired-in components. Existing tests keep passing.

## Storybook

One story file per component with light, dark, reduced-motion and mobile variants (toolbar globals for theme; viewport addon for mobile; a story arg toggles reduced motion).

## Decisions to record

- Storybook 11 instead of 8 (Vite 8 support).
- Radix dropdown for OriginMenu; no dnd-kit yet.
- Motion Lab lives in `packages/ui`, not a separate app.
