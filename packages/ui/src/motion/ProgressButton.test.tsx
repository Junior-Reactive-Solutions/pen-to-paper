import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProgressButton } from "./ProgressButton";

function deferred() {
  let resolve!: () => void;
  let reject!: () => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("ProgressButton", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("goes idle, working, done, then back to idle after 1.2 seconds", async () => {
    const d = deferred();
    let report: (p: number) => void = () => {};
    render(
      <ProgressButton
        label="Save now"
        workingLabel="Saving"
        onAction={(r) => {
          report = r;
          return d.promise;
        }}
      />,
    );
    const btn = screen.getByRole("button", { name: "Save now" });
    expect(btn).toHaveAttribute("data-phase", "idle");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("data-phase", "working");
    expect(btn).toHaveAttribute("aria-busy", "true");
    act(() => report(40));
    expect(screen.getByRole("status")).toHaveTextContent("Saving 40 percent");
    await act(async () => d.resolve());
    expect(btn).toHaveAttribute("data-phase", "done");
    expect(screen.getByRole("status")).toHaveTextContent("Save now complete");
    act(() => void vi.advanceTimersByTime(1200));
    expect(btn).toHaveAttribute("data-phase", "idle");
  });

  it("shows Retry on failure and runs again when clicked", async () => {
    const onAction = vi
      .fn()
      .mockRejectedValueOnce(new Error("no"))
      .mockResolvedValueOnce(undefined);
    render(<ProgressButton label="Upload cover" onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: "Upload cover" }));
    await act(async () => {});
    const btn = screen.getByRole("button", { name: "Retry" });
    expect(btn).toHaveAttribute("data-phase", "error");
    expect(screen.getByRole("status")).toHaveTextContent("Upload cover failed");
    fireEvent.click(btn);
    await act(async () => {});
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(btn).toHaveAttribute("data-phase", "done");
  });

  it("ignores clicks while working", () => {
    const onAction = vi.fn(() => new Promise<void>(() => {}));
    render(<ProgressButton label="Save" onAction={onAction} />);
    const btn = screen.getByRole("button", { name: "Save" });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(onAction).toHaveBeenCalledOnce();
  });
});
