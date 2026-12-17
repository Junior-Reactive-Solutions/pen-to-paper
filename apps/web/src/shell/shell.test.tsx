import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { setViewportWidth } from "../test/viewport";
import { Sheet } from "./Sheet";

function SheetHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Example">
        <button type="button">First</button>
        <button type="button">Last</button>
      </Sheet>
    </>
  );
}

describe("Sheet", () => {
  it("opens as a labelled dialog and focuses its first control", () => {
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    const dialog = screen.getByRole("dialog", { name: "Example" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Close example" })).toHaveFocus();
  });

  it("keeps Tab inside the dialog", () => {
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    const last = screen.getByText("Last");
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(screen.getByRole("button", { name: "Close example" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the opener", async () => {
    render(<SheetHarness />);
    const opener = screen.getByText("Open");
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it("slides up from the bottom on a phone", () => {
    setViewportWidth(390);
    render(<SheetHarness />);
    fireEvent.click(screen.getByText("Open"));
    expect(screen.getByRole("dialog").className).toContain("rounded-t-window");
  });
});
