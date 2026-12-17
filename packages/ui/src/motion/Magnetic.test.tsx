import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Magnetic, magnetOffset } from "./Magnetic";
import { MotionPrefsProvider } from "./prefs";

const rect = { left: 100, top: 100, width: 100, height: 40 };

describe("magnetOffset", () => {
  it("leans toward the pointer by the strength", () => {
    expect(magnetOffset(rect, { x: 250, y: 120 }, 80, 0.35)).toEqual({ x: 100 * 0.35, y: 0 });
  });
  it("does nothing outside the radius", () => {
    expect(magnetOffset(rect, { x: 600, y: 600 }, 80, 0.35)).toEqual({ x: 0, y: 0 });
  });
});

describe("magnetOffset limit", () => {
  it("never moves further than maxShift, so the pull stays gentle", () => {
    const o = magnetOffset(rect, { x: 330, y: 120 }, 200, 1, 9);
    expect(o).toEqual({ x: 9, y: 0 });
  });
});

describe("Magnetic", () => {
  it("is active by default", () => {
    render(
      <Magnetic>
        <button>Open the studio</button>
      </Magnetic>,
    );
    expect(screen.getByText("Open the studio").closest("[data-magnetic]")).toHaveAttribute(
      "data-magnetic",
      "on",
    );
  });
  it("is off under reduced motion", () => {
    render(
      <MotionPrefsProvider value={{ reduced: true }}>
        <Magnetic>
          <button>Open</button>
        </Magnetic>
      </MotionPrefsProvider>,
    );
    expect(screen.getByText("Open").closest("[data-magnetic]")).toHaveAttribute(
      "data-magnetic",
      "off",
    );
  });
  it("is off for coarse pointers", () => {
    render(
      <MotionPrefsProvider value={{ coarse: true }}>
        <Magnetic>
          <button>Open</button>
        </Magnetic>
      </MotionPrefsProvider>,
    );
    expect(screen.getByText("Open").closest("[data-magnetic]")).toHaveAttribute(
      "data-magnetic",
      "off",
    );
  });
});
