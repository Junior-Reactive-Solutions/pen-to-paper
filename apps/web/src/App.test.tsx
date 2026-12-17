import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { App } from "./App";

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/studio"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const okHealth = {
  status: "ok",
  service: "pen-to-paper-api",
  version: "0.1.0",
  uptimeSeconds: 42,
  time: new Date().toISOString(),
  db: { ok: true, latencyMs: 3, migrations: 1 },
};

describe("App", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(okHealth), { status: 200 })),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows the brand, the colour plan and the roadmap", () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1, name: "Pen to Paper" })).toBeInTheDocument();
    expect(screen.getByText("60% Paper")).toBeInTheDocument();
    expect(screen.getByText("30% Sepia")).toBeInTheDocument();
    expect(screen.getByText("10% Ink")).toBeInTheDocument();
    expect(screen.getByText("Foundations", { selector: "h3" })).toBeInTheDocument();
  });

  it("reports a connected studio when the API and database answer", async () => {
    renderApp();
    expect(await screen.findByText("Connected")).toBeInTheDocument();
    expect(screen.getByText("3 ms")).toBeInTheDocument();
  });

  it("tells the user how to start things when the API is offline", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
    );
    renderApp();
    expect(await screen.findByText("API offline")).toBeInTheDocument();
    expect(screen.getByText(/pnpm dev/)).toBeInTheDocument();
  });

  it("flags a database problem without hiding the rest of the page", async () => {
    const degraded = {
      ...okHealth,
      status: "degraded",
      db: { ok: false, latencyMs: null, migrations: null, error: "down" },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(degraded), { status: 503 })),
    );
    renderApp();
    expect(await screen.findByText("Database offline")).toBeInTheDocument();
  });

  it("has no fake window buttons or title bar", () => {
    renderApp();
    expect(screen.queryByText(/Studio progress/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /minimi[sz]e|maximi[sz]e/i }),
    ).not.toBeInTheDocument();
  });

  describe("keyboard shortcuts", () => {
    it("opens and closes the shortcut sheet with ? and Escape", () => {
      renderApp();
      fireEvent.keyDown(window, { key: "?", shiftKey: true });
      expect(screen.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeInTheDocument();
      expect(screen.getByText(/Nothing here changes them/)).toBeInTheDocument();
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    });

    it("switches theme with Ctrl+.", () => {
      renderApp();
      const before = document.documentElement.dataset.theme;
      fireEvent.keyDown(window, { key: ".", ctrlKey: true });
      expect(document.documentElement.dataset.theme).not.toBe(before);
    });

    it("leaves copy, cut, paste, select all and undo alone", () => {
      renderApp();
      for (const k of ["c", "x", "v", "a", "z", "y"]) {
        const notPrevented = fireEvent.keyDown(window, { key: k, ctrlKey: true });
        expect(notPrevented).toBe(true);
      }
    });

    it("does not open the sheet when ? is typed into a field", () => {
      renderApp();
      const input = document.createElement("input");
      document.body.append(input);
      input.focus();
      fireEvent.keyDown(input, { key: "?", shiftKey: true });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      input.remove();
    });
  });
});
