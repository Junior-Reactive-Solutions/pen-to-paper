import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { LiquidHeart } from "./LiquidHeart";
import { MotionPrefsProvider } from "./prefs";

function Harness({ reduced = false }: { reduced?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <MotionPrefsProvider value={{ reduced }}>
      <LiquidHeart
        pressed={on}
        onPressedChange={setOn}
        label="Love this poem"
        count={on ? 13 : 12}
      />
    </MotionPrefsProvider>
  );
}

describe("LiquidHeart", () => {
  it("is a labelled toggle button that flips aria-pressed", () => {
    render(<Harness />);
    const btn = screen.getByRole("button", { name: "Love this poem" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("shows the count", () => {
    render(<Harness />);
    expect(screen.getByText("12")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("13")).toBeInTheDocument();
  });

  it("works with reduced motion", () => {
    render(<Harness reduced />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });
});
