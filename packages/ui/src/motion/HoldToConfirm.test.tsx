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

describe("HoldToConfirm on touch and mouse", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("cannot be selected, dragged or opened as a long-press menu", () => {
    render(<HoldToConfirm label="delete" onConfirm={() => {}} />);
    const btn = screen.getByRole("button", { name: /^Delete/ });
    expect(btn.className).toContain("select-none");
    expect(btn.className).toContain("touch-none");
    expect(fireEvent.contextMenu(btn)).toBe(false);
    expect(fireEvent.dragStart(btn)).toBe(false);
  });

  it("clears any selection the moment the hold begins", () => {
    const spy = vi.spyOn(window, "getSelection");
    render(<HoldToConfirm label="delete" onConfirm={() => {}} />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /^Delete/ }));
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("ignores a right click", () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="delete" onConfirm={onConfirm} duration={500} />);
    const btn = screen.getByRole("button", { name: /^Delete/ });
    fireEvent.pointerDown(btn, { button: 2 });
    act(() => void vi.advanceTimersByTime(600));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("pulses when the hold completes", () => {
    render(<HoldToConfirm label="delete" onConfirm={() => {}} duration={500} />);
    fireEvent.pointerDown(screen.getByRole("button", { name: /^Delete/ }));
    act(() => void vi.advanceTimersByTime(500));
    expect(screen.getByTestId("confirm-pulse")).toBeInTheDocument();
  });
});
