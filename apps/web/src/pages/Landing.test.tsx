import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "../App";

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Landing page", () => {
  it("welcomes visitors with one heading and two ways in", () => {
    renderAt("/");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Enter the Reading Room" })).toHaveAttribute(
      "href",
      "/reading-room",
    );
    expect(screen.getByRole("link", { name: "Open the studio" })).toHaveAttribute(
      "href",
      "/studio",
    );
  });

  it("has no studio sidebar or dock", () => {
    renderAt("/");
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Quick actions" })).not.toBeInTheDocument();
  });

  it("introduces the three parts of the site", () => {
    renderAt("/");
    for (const name of ["Novels on a shelf", "Poems by mood", "A quiet Reading Room"]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("lets the visitor switch theme", () => {
    renderAt("/");
    expect(screen.getByRole("switch", { name: "Lamplight (dark theme)" })).toBeInTheDocument();
  });

  it("can be indexed, while studio pages ask not to be", () => {
    const { unmount } = renderAt("/");
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
    unmount();
    renderAt("/library");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
  });

  it("keeps the studio progress page at /studio", () => {
    renderAt("/studio");
    expect(screen.getByRole("navigation", { name: "Studio" })).toBeInTheDocument();
    expect(screen.getByText("Studio connection")).toBeInTheDocument();
  });
});
