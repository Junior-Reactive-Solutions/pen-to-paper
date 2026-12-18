import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const book = {
  id: "b1",
  title: "The Salt Road",
  subtitle: null,
  slug: "the-salt-road",
  logline: "A walk.",
  blurb: "She walks.",
  genre: "Literary",
  tags: [],
  coverStyle: null,
  wordCount: 1200,
  publishedAt: "2026-01-01",
  likes: 0,
  priceCents: null,
  currency: null,
  owned: false,
  chapters: [
    { id: "c1", kind: "chapter", number: 1, title: "Dust", wordCount: 600, locked: false },
    { id: "c2", kind: "chapter", number: 2, title: "Salt", wordCount: 600, locked: false },
  ],
};
const chapter = (id: "c1" | "c2") => ({
  id,
  kind: "chapter",
  number: id === "c1" ? 1 : 2,
  title: id === "c1" ? "Dust" : "Salt",
  wordCount: 600,
  content: null,
  contentText: id === "c1" ? "The road was dust." : "The sea was salt.",
  nextId: id === "c1" ? "c2" : null,
  previousId: id === "c1" ? null : "c1",
});

function serve(extra: Record<string, () => Response> = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = url.replace("/api", "").split("?")[0]!;
      const routes: Record<string, () => Response> = {
        "/public/books/the-salt-road": () => json(book),
        "/public/books/the-salt-road/chapters/c1": () => json(chapter("c1")),
        "/public/books/the-salt-road/chapters/c2": () => json(chapter("c2")),
        ...extra,
      };
      return (routes[key] ?? (() => json({ error: "nope" }, 404)))();
    }),
  );
}
function app(path: string) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const view = () => screen.findByRole("main", { name: "Book view" });
// Long enough for a title card to come and go.
const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name }, { timeout: 4000 });
const cardGone = () =>
  waitFor(() => expect(screen.queryByTestId("title-card")).not.toBeInTheDocument(), {
    timeout: 4000,
  });

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
});
afterEach(() => vi.unstubAllGlobals());

describe("book view", () => {
  it("shows the chapter as pages, with the page number and a way out", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    await view();
    expect(await heading("Dust")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exit book view" })).toBeInTheDocument();
  });

  it("turns to the next chapter with the right arrow key and back with the left", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    await heading("Dust");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(await heading("Salt")).toBeInTheDocument();
    await cardGone();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(await heading("Dust")).toBeInTheDocument();
  });

  it("turns the page when a finger swipes from right to left, and back the other way", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    const stage = await view();
    await heading("Dust");
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 400, pointerType: "touch" });
    fireEvent.pointerUp(stage, { clientX: 150, clientY: 410, pointerType: "touch" });
    expect(await heading("Salt")).toBeInTheDocument();
    await cardGone();
    fireEvent.pointerDown(stage, { clientX: 100, clientY: 400, pointerType: "touch" });
    fireEvent.pointerUp(stage, { clientX: 260, clientY: 395, pointerType: "touch" });
    expect(await heading("Dust")).toBeInTheDocument();
  });

  it("shows a title card between chapters, naming the one that is opening", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    await heading("Dust");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const card = await screen.findByTestId("title-card");
    expect(card).toHaveTextContent("Chapter 2");
    expect(card).toHaveTextContent("Salt");
    await heading("Salt");
    await cardGone();
  });

  it("opens a locked chapter's note without a title card", async () => {
    serve({
      "/public/books/the-salt-road": () =>
        json({ ...book, chapters: [book.chapters[0], { ...book.chapters[1], locked: true }] }),
      "/public/books/the-salt-road/chapters/c2": () =>
        json({ error: "Locked", bookId: "b1", priceCents: 5000, currency: "UGX" }, 402),
    });
    app("/read/n/the-salt-road/c1/pages");
    await heading("Dust");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.queryByTestId("title-card")).not.toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "See how to unlock it" })).toBeInTheDocument();
  });

  it("does not turn on an up-and-down swipe", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    const stage = await view();
    await heading("Dust");
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 600, pointerType: "touch" });
    fireEvent.pointerUp(stage, { clientX: 240, clientY: 200, pointerType: "touch" });
    expect(screen.getByRole("heading", { level: 1, name: "Dust" })).toBeInTheDocument();
  });

  it("leaves with Escape, back to the ordinary reader at the same chapter", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    await heading("Dust");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(await screen.findByRole("link", { name: /Book view/ })).toBeInTheDocument();
    expect(screen.queryByRole("main", { name: "Book view" })).not.toBeInTheDocument();
  });

  it("leaves with the X button too", async () => {
    serve();
    app("/read/n/the-salt-road/c1/pages");
    await heading("Dust");
    fireEvent.click(screen.getByRole("button", { name: "Exit book view" }));
    expect(screen.queryByRole("main", { name: "Book view" })).not.toBeInTheDocument();
  });

  it("points to the unlock page for a chapter that must be bought", async () => {
    serve({
      "/public/books/the-salt-road/chapters/c2": () =>
        json({ error: "Locked", bookId: "b1", priceCents: 5000, currency: "UGX" }, 402),
    });
    app("/read/n/the-salt-road/c2/pages");
    expect(await screen.findByRole("link", { name: "See how to unlock it" })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road/c2",
    );
  });

  it("is opened from the ordinary reader", async () => {
    serve();
    app("/read/n/the-salt-road/c1");
    expect(await screen.findByRole("link", { name: /Book view/ })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road/c1/pages",
    );
  });
});
