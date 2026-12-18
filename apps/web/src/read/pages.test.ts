import { describe, expect, it } from "vitest";
import { clampPage, flipPlan, pageCount, swipeDirection, tapDirection } from "./pages";

describe("pageCount", () => {
  it("counts the columns the chapter flows into, never fewer than one", () => {
    expect(pageCount(0, 400, 40)).toBe(1);
    expect(pageCount(400, 400, 40)).toBe(1);
    expect(pageCount(840, 400, 40)).toBe(2);
    // Three columns: 400 + 40 + 400 + 40 + 400.
    expect(pageCount(1280, 400, 40)).toBe(3);
    // Sub-pixel widths from the browser still give whole pages.
    expect(pageCount(1279.6, 400, 40)).toBe(3);
  });
});

describe("clampPage", () => {
  it("keeps the first page of a view on a page that exists, aligned to the spread", () => {
    expect(clampPage(-3, 10, 1)).toBe(0);
    expect(clampPage(12, 10, 1)).toBe(9);
    expect(clampPage(5, 10, 2)).toBe(4);
    expect(clampPage(9, 10, 2)).toBe(8);
  });
});

describe("flipPlan", () => {
  it("turns one page forward: the old page lifts away over the new one", () => {
    expect(flipPlan(3, "next", 1)).toEqual({
      to: 4,
      under: [4],
      leaf: { side: "right", front: 3, back: null },
    });
  });

  it("turns one page back: the earlier page comes down over the current one", () => {
    expect(flipPlan(3, "prev", 1)).toEqual({
      to: 2,
      under: [3],
      leaf: { side: "left", front: 2, back: null },
    });
  });

  it("turns a spread forward over the spine", () => {
    expect(flipPlan(2, "next", 2)).toEqual({
      to: 4,
      under: [2, 5],
      leaf: { side: "right", front: 3, back: 4 },
    });
  });

  it("turns a spread back over the spine", () => {
    expect(flipPlan(4, "prev", 2)).toEqual({
      to: 2,
      under: [2, 5],
      leaf: { side: "left", front: 4, back: 3 },
    });
  });
});

describe("gestures", () => {
  it("reads a sideways swipe as a page turn and ignores scrolls and small wobbles", () => {
    expect(swipeDirection(-80, 10)).toBe("next");
    expect(swipeDirection(90, -12)).toBe("prev");
    expect(swipeDirection(-20, 2)).toBeNull();
    expect(swipeDirection(-70, 120)).toBeNull();
  });

  it("turns forward from a tap on the right of the page and back from the left", () => {
    expect(tapDirection(350, 400)).toBe("next");
    expect(tapDirection(40, 400)).toBe("prev");
    expect(tapDirection(200, 400)).toBeNull();
  });
});
