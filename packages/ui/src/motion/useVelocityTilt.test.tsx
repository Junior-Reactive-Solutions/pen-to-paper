import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { MotionPrefsProvider } from "./prefs";
import { tiltFromVelocity, useVelocityTilt } from "./useVelocityTilt";

describe("tiltFromVelocity", () => {
  it("scales with velocity and caps at 12 degrees", () => {
    expect(tiltFromVelocity(100)).toBeCloseTo(2);
    expect(tiltFromVelocity(5000)).toBe(12);
    expect(tiltFromVelocity(-5000)).toBe(-12);
  });
});

describe("useVelocityTilt", () => {
  it("tilts with drag speed and settles to flat on release", () => {
    const { result } = renderHook(() => useVelocityTilt());
    result.current.handlers.onPointerMove({ clientX: 0, clientY: 0, timeStamp: 0 });
    result.current.handlers.onPointerMove({ clientX: 16, clientY: 0, timeStamp: 16 });
    expect(result.current.raw.rotateZ.get()).toBe(12);
    result.current.handlers.onPointerUp();
    expect(result.current.raw.rotateZ.get()).toBe(0);
  });

  it("stays flat under reduced motion", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <MotionPrefsProvider value={{ reduced: true }}>{children}</MotionPrefsProvider>
    );
    const { result } = renderHook(() => useVelocityTilt(), { wrapper });
    result.current.handlers.onPointerMove({ clientX: 0, clientY: 0, timeStamp: 0 });
    result.current.handlers.onPointerMove({ clientX: 50, clientY: 0, timeStamp: 16 });
    expect(result.current.disabled).toBe(true);
    expect(result.current.raw.rotateZ.get()).toBe(0);
  });
});
