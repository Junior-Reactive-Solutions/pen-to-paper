/**
 * The arithmetic of the book view. A chapter flows into columns one page wide; a view shows one
 * page on a phone or two (a spread) on a wide screen, and a page turn is planned from page numbers
 * alone so it can be tested without a browser.
 */

export type Turn = "next" | "prev";

/** How many pages a chapter fills, given how wide its column flow is. */
export function pageCount(scrollWidth: number, pageWidth: number, gap: number): number {
  if (pageWidth <= 0) return 1;
  return Math.max(1, Math.round((scrollWidth + gap) / (pageWidth + gap)));
}

/** The first page of a view, kept inside the chapter and on a spread boundary. */
export function clampPage(page: number, pages: number, perView: 1 | 2): number {
  const last = Math.max(0, pages - 1);
  const p = Math.min(Math.max(0, Math.round(page)), last);
  return p - (p % perView);
}

export interface FlipPlan {
  /** The first page of the view after the turn. */
  to: number;
  /** Pages lying still beneath the turning leaf, left to right. */
  under: number[];
  /** The turning leaf: the page on its front and, on a spread, the one on its back. */
  leaf: { front: number; back: number | null };
}

/**
 * What a turn shows. Forward, the right-hand leaf is peeled over to the left. Turning back is the
 * forward turn out of the earlier view, run in reverse, so both lift the very same sheet.
 */
export function flipPlan(from: number, turn: Turn, perView: 1 | 2): FlipPlan {
  const to = turn === "next" ? from + perView : from - perView;
  const first = Math.min(from, to);
  return perView === 1
    ? { to, under: [first + 1], leaf: { front: first, back: null } }
    : { to, under: [first, first + 3], leaf: { front: first + 1, back: first + 2 } };
}

/** A sideways swipe of at least 48 px that is more across than down turns the page. */
export function swipeDirection(dx: number, dy: number): Turn | null {
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx < 0 ? "next" : "prev";
}

/** A tap in the outer third of the page turns it; the middle is left for the controls. */
export function tapDirection(x: number, width: number): Turn | null {
  if (x > (width * 2) / 3) return "next";
  if (x < width / 3) return "prev";
  return null;
}
