import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionPrefsProvider } from "./prefs";
import { SkeletonBlock, SkeletonHandoff } from "./SkeletonHandoff";

const skeleton = <SkeletonBlock className="h-8 w-40" />;

describe("SkeletonHandoff", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is busy and shimmering while loading", () => {
    const { container } = render(
      <SkeletonHandoff loading skeleton={skeleton}>
        <p>Real</p>
      </SkeletonHandoff>,
    );
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(container.firstElementChild).toHaveAttribute("data-shimmer", "true");
    expect(screen.queryByText("Real")).not.toBeInTheDocument();
  });

  it("hands over to the content when loaded", () => {
    render(
      <SkeletonHandoff loading={false} skeleton={skeleton}>
        <p>Real</p>
      </SkeletonHandoff>,
    );
    expect(screen.getByText("Real")).toBeInTheDocument();
  });

  it("says the ink is warming after 3 seconds", () => {
    render(
      <SkeletonHandoff loading skeleton={skeleton}>
        <p>Real</p>
      </SkeletonHandoff>,
    );
    expect(screen.queryByText("Warming the ink…")).not.toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(3000));
    expect(screen.getByText("Warming the ink…")).toBeInTheDocument();
  });

  it("does not shimmer under reduced motion", () => {
    const { container } = render(
      <MotionPrefsProvider value={{ reduced: true }}>
        <SkeletonHandoff loading skeleton={skeleton}>
          <p>Real</p>
        </SkeletonHandoff>
      </MotionPrefsProvider>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-shimmer", "false");
  });
});
