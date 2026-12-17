import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axe from "axe-core";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const book = {
  id: "b1",
  title: "The Salt Road",
  subtitle: "A walk",
  slug: "salt",
  logline: "A walk.",
  blurb: "She walks.",
  genre: "Literary",
  tags: [],
  coverStyle: null,
  wordCount: 1200,
  publishedAt: null,
  likes: 1,
  chapters: [{ id: "c1", kind: "chapter", number: 1, title: "Dust", wordCount: 600 }],
};
const routes: Record<string, unknown> = {
  "/public/books": [{ ...book, chapters: undefined }],
  "/public/poems": [
    {
      id: "p1",
      title: "Lamp",
      slug: "lamp",
      genre: "romance",
      aesthetic: null,
      contentText: "a\nb",
      likes: 0,
    },
  ],
  "/public/books/salt": book,
  "/public/books/salt/chapters/c1": {
    ...book.chapters[0],
    content: null,
    contentText: "She walked.",
    nextId: null,
    previousId: null,
  },
  "/public/poems/lamp": {
    id: "p1",
    title: "Lamp",
    slug: "lamp",
    genre: "romance",
    aesthetic: null,
    contentText: "a\nb",
    likes: 0,
  },
  "/public/likes/book/b1": { likes: 1, liked: false },
  "/public/likes/poem/p1": { likes: 0, liked: false },
  "/health": { status: "ok" },
};

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = url.replace("/api", "").split("?")[0]!;
      return key in routes ? json(routes[key]) : json({ error: "nope" }, 404);
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function violations(path: string, ready: () => Promise<unknown>) {
  const { container } = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await ready();
  // jsdom cannot compute colours or layout, so contrast is checked in the design tokens' own tests and in a real browser.
  const result = await axe.run(container, {
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`);
}

describe("accessibility (axe, serious and critical only)", () => {
  it("landing", async () =>
    expect(await violations("/", () => screen.findByRole("heading", { level: 1 }))).toEqual([]));
  it("sign in", async () =>
    expect(await violations("/sign-in", () => screen.findByRole("heading", { level: 1 }))).toEqual(
      [],
    ));
  it("reading room, novels", async () =>
    expect(
      await violations("/read", () => screen.findByRole("link", { name: /The Salt Road/ })),
    ).toEqual([]));
  it("book page", async () =>
    expect(
      await violations("/read/n/salt", () => screen.findByRole("link", { name: "Start reading" })),
    ).toEqual([]));
  it("reader", async () =>
    expect(
      await violations("/read/n/salt/c1", () => screen.findByRole("heading", { name: "Dust" })),
    ).toEqual([]));
  it("poem page", async () =>
    expect(
      await violations("/read/p/lamp", () => screen.findByRole("button", { name: "Love Lamp" })),
    ).toEqual([]));
  it("not found", async () =>
    expect(await violations("/nowhere", () => screen.findByRole("heading", { level: 1 }))).toEqual(
      [],
    ));
});
