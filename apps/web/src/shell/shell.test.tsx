import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { setViewportWidth } from "../test/viewport";
import { Dock } from "./Dock";
import { Sheet } from "./Sheet";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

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

describe("Sidebar", () => {
  it("links the four sections and marks the current one", () => {
    render(
      <MemoryRouter initialEntries={["/poems"]}>
        <Sidebar />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Studio" });
    for (const name of ["Library", "Poems", "Creative Box", "Reading Room"]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Poems" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("Dock", () => {
  const props = () => ({
    theme: "light" as const,
    sidebarOpen: true,
    onToggleSidebar: vi.fn(),
    onToggleTheme: vi.fn(),
    onShowShortcuts: vi.fn(),
  });

  it("runs its actions", () => {
    const p = props();
    render(<Dock {...p} />);
    fireEvent.click(screen.getByRole("button", { name: "Show or hide the sidebar" }));
    fireEvent.click(screen.getByRole("button", { name: "Switch to Lamplight (dark)" }));
    fireEvent.click(screen.getByRole("button", { name: "Keyboard shortcuts" }));
    expect(p.onToggleSidebar).toHaveBeenCalledOnce();
    expect(p.onToggleTheme).toHaveBeenCalledOnce();
    expect(p.onShowShortcuts).toHaveBeenCalledOnce();
  });

  it("marks New and Search as coming soon", () => {
    render(<Dock {...props()} />);
    expect(screen.getByRole("button", { name: "New (coming soon)" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "Search (coming soon)" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("TabBar", () => {
  it("shows the four sections and opens More", () => {
    const onMore = vi.fn();
    render(
      <MemoryRouter initialEntries={["/library"]}>
        <TabBar onMore={onMore} />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Sections" });
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
    expect(within(nav).getByRole("link", { name: "Library" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    fireEvent.click(within(nav).getByRole("button", { name: "More" }));
    expect(onMore).toHaveBeenCalledOnce();
  });
});
