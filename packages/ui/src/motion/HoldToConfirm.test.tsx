import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HoldToConfirm } from "./HoldToConfirm";

describe("HoldToConfirm", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("confirms only after the full hold", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="delete" onConfirm={onConfirm} duration={1200} />);
    const btn = screen.getByRole("button", { name: /^Delete/ });
    fireEvent.pointerDown(btn);
    act(() => void vi.advanceTimersByTime(1199));
    expect(onConfirm).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(btn).toHaveAttribute("data-state", "done");
  });

  it("drains and does not confirm when released early", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="delete" onConfirm={onConfirm} />);
    const btn = screen.getByRole("button", { name: /^Delete/ });
    fireEvent.pointerDown(btn);
    act(() => void vi.advanceTimersByTime(500));
    fireEvent.pointerUp(btn);
    act(() => void vi.advanceTimersByTime(2000));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(btn).toHaveAttribute("data-state", "idle");
  });

  it("works from the keyboard with Space", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="publish" onConfirm={onConfirm} duration={1000} />);
    const btn = screen.getByRole("button", { name: /^Publish/ });
    fireEvent.keyDown(btn, { key: " " });
    act(() => void vi.advanceTimersByTime(1000));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("has a screen reader hint and a no-hold fallback", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="delete" onConfirm={onConfirm} />);
    expect(screen.getByText("Press and hold to delete")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete without holding" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
