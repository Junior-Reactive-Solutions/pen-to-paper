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
