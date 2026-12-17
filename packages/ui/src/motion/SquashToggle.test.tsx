import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { MotionPrefsProvider } from "./prefs";
import { SquashToggle } from "./SquashToggle";

function Harness({ reduced = false }: { reduced?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <MotionPrefsProvider value={{ reduced }}>
      <SquashToggle checked={on} onCheckedChange={setOn} label="Lamplight" />
    </MotionPrefsProvider>
  );
}

describe("SquashToggle", () => {
  it("is a switch that reflects and flips its state", () => {
    render(<Harness />);
    const sw = screen.getByRole("switch", { name: "Lamplight" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
  });

  it("still works with reduced motion", () => {
    render(<Harness reduced />);
    const sw = screen.getByRole("switch");
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
  });
});
