import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { App } from "../App";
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
    searchOpen: false,
    onSearchOpenChange: vi.fn(),
    onToggleSidebar: vi.fn(),
    onToggleTheme: vi.fn(),
    onShowShortcuts: vi.fn(),
  });

  it("runs its actions", () => {
    const p = props();
    render(<Dock {...p} />);
    fireEvent.click(screen.getByRole("button", { name: "Show or hide the sidebar" }));
    fireEvent.click(screen.getByRole("switch", { name: "Lamplight (dark theme)" }));
    fireEvent.click(screen.getByRole("button", { name: "Keyboard shortcuts" }));
    expect(p.onToggleSidebar).toHaveBeenCalledOnce();
    expect(p.onToggleTheme).toHaveBeenCalledOnce();
    expect(p.onShowShortcuts).toHaveBeenCalledOnce();
  });

  it("marks New as coming soon", () => {
    render(<Dock {...props()} />);
    expect(screen.getByRole("button", { name: "New (coming soon)" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("opens search from its button", () => {
    const p = props();
    render(<Dock {...p} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(p.onSearchOpenChange).toHaveBeenCalledWith(true);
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

function renderAppAt(path: string, width = 1280) {
  setViewportWidth(width);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new TypeError("offline"))),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AppShell", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the sidebar and dock on a laptop", () => {
    renderAppAt("/nowhere");
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Quick actions" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Sections" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });

  it("shows the tab bar and no sidebar on a phone", () => {
    renderAppAt("/nowhere", 390);
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Quick actions" })).not.toBeInTheDocument();
  });

  it("hides and restores the sidebar with the dock button and Ctrl+\\", () => {
    renderAppAt("/nowhere");
    fireEvent.click(screen.getByRole("button", { name: "Show or hide the sidebar" }));
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "\\", ctrlKey: true });
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
  });

  it("opens More on a phone with theme and shortcuts", () => {
    renderAppAt("/nowhere", 390);
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    const more = screen.getByRole("dialog", { name: "More" });
    expect(
      within(more).getByRole("switch", { name: "Lamplight (dark theme)" }),
    ).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Keyboard shortcuts" })).toBeInTheDocument();
    expect(within(more).getByRole("link", { name: "Build progress" })).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    // Search lives in the top bar on a phone, not tucked away in More.
    expect(within(more).queryByRole("button", { name: "Search" })).not.toBeInTheDocument();
  });

  it("keeps a visible Search button in the phone's top bar", () => {
    renderAppAt("/nowhere", 390);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const dialog = screen.getByRole("dialog", { name: "Search" });
    expect(within(dialog).getByRole("combobox")).toBeInTheDocument();
  });

  it("returns focus to the dock after closing the shortcuts sheet", async () => {
    renderAppAt("/nowhere");
    const button = screen.getByRole("button", { name: "Keyboard shortcuts" });
    button.focus();
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Keyboard shortcuts" }), {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(button).toHaveFocus();
  });

  it("opens search with Ctrl+K on a laptop", () => {
    renderAppAt("/nowhere");
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByRole("combobox", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByText("Type to search your work")).toBeInTheDocument();
  });

  it("opens search in a sheet on a phone", () => {
    renderAppAt("/nowhere", 390);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = screen.getByRole("dialog", { name: "Search" });
    expect(within(dialog).getByRole("combobox")).toBeInTheDocument();
  });

  it("switches theme with the toggle in the dock", () => {
    renderAppAt("/nowhere");
    fireEvent.click(screen.getByRole("switch", { name: "Lamplight (dark theme)" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("shows a not-found view for unknown paths", () => {
    renderAppAt("/nowhere");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the studio" })).toHaveAttribute(
      "href",
      "/studio",
    );
  });
});
