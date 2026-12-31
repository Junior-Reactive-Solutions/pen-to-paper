import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { moved } from "./book/Binder";

type Handler = (init: RequestInit | undefined, url: string) => unknown | Response;
function api(routes: Record<string, Handler>) {
  const calls: { method: string; url: string; body?: unknown }[] = [];
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push({
      method,
      url,
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    });
    const key = `${method} ${url.replace("/api", "").split("?")[0]}`;
    const h = routes[key];
    if (!h) return new Response(JSON.stringify({ error: `unmocked ${key}` }), { status: 404 });
    const out = h(init, url);
    return out instanceof Response ? out : new Response(JSON.stringify(out), { status: 200 });
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}
const signedIn = {
  "GET /account/me": () => ({ id: "u1", email: "a@b.test", name: "A", role: "author" }),
};
const book = (over = {}) => ({
  id: "b1",
  title: "The Salt Road",
  subtitle: null,
  slug: "the-salt-road",
  logline: null,
  blurb: null,
  genre: null,
  tags: [],
  coverStyle: null,
  status: "drafting",
  visibility: "private",
  wordCount: 600,
  chapterCount: 2,
  updatedAt: "2026-01-01",
  ...over,
});
const sec = (id: string, n: number, title: string) => ({
  id,
  kind: "chapter",
  number: n,
  position: n,
  title,
  synopsis: "",
  wordCount: 300,
  status: "draft",
  version: 1,
});

function at(path: string) {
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
afterEach(() => vi.unstubAllGlobals());

describe("moved", () => {
  it("moves an id one step and refuses to leave the list", () => {
    expect(moved(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moved(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    expect(moved(["a", "b", "c"], 0, -1)).toBeNull();
    expect(moved(["a", "b", "c"], 2, 1)).toBeNull();
  });
});

describe("studio guard", () => {
  it("sends a signed-out visitor to the sign-in page", async () => {
    api({ "GET /account/me": () => new Response("{}", { status: 401 }) });
    at("/library");
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("keeps a reader's account out of the studio and points back to reading", async () => {
    api({
      "GET /account/me": () => ({ id: "r1", email: "r@b.test", name: "R", role: "reader" }),
    });
    at("/library");
    expect(await screen.findByText(/This room is the writer/)).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Studio" })).not.toBeInTheDocument();
  });
});

describe("Writer's desk", () => {
  it("greets the author and offers the last book worked on", async () => {
    api({ ...signedIn, "GET /studio/books": () => [book()] });
    at("/studio");
    expect(await screen.findByText(/Pick up where you left off/)).toBeInTheDocument();
    expect(screen.getAllByText("The Salt Road").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /See how far the build has come/ })).toHaveAttribute(
      "href",
      "/studio/progress",
    );
  });
});

describe("Library", () => {
  it("shows each book as a cover with its chapter and word count", async () => {
    api({ ...signedIn, "GET /studio/books": () => [book()] });
    at("/library");
    const link = await screen.findByRole("link", { name: /The Salt Road/ });
    expect(link).toHaveAttribute("href", "/library/b1");
    expect(within(link).getByText(/2 chapters/)).toBeInTheDocument();
    expect(within(link).getByText(/600 words/)).toBeInTheDocument();
  });

  it("welcomes the first book on an empty shelf", async () => {
    api({ ...signedIn, "GET /studio/books": () => [] });
    at("/library");
    expect(await screen.findByText("The shelf is bare")).toBeInTheDocument();
  });

  it("starts a book and opens it", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/books": () => [],
      "POST /studio/books": () => book({ id: "new1", title: "Fresh" }),
      "GET /studio/books/new1": () => ({ ...book({ id: "new1", title: "Fresh" }), sections: [] }),
    });
    at("/library");
    fireEvent.change(await screen.findByLabelText("Title of the new book"), {
      target: { value: "Fresh" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Start book/ }));
    expect(await screen.findByRole("heading", { name: "Fresh" })).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ title: "Fresh" });
  });
});

describe("Book workspace", () => {
  const detail = () => ({ ...book(), sections: [sec("s1", 1, "Dusk"), sec("s2", 2, "Dawn")] });

  it("lists chapters in order with a way to write each", async () => {
    api({ ...signedIn, "GET /studio/books/b1": detail });
    at("/library/b1");
    const list = await screen.findByRole("list", { name: "Chapters" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getAllByRole("link", { name: /Dusk/ })[0]).toHaveAttribute(
      "href",
      "/studio/chapters/s1",
    );
  });

  it("reorders by sending every chapter id in the new order", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/books/b1": detail,
      "POST /studio/books/b1/sections/order": () => ({ ok: true }),
    });
    at("/library/b1");
    fireEvent.click(await screen.findByRole("button", { name: "Move Dawn up" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/sections/order"))).toBe(true));
    expect(calls.find((c) => c.url.endsWith("/sections/order"))?.body).toEqual({
      ids: ["s2", "s1"],
    });
  });

  it("cannot move the first chapter up or the last down", async () => {
    api({ ...signedIn, "GET /studio/books/b1": detail });
    at("/library/b1");
    expect(await screen.findByRole("button", { name: "Move Dusk up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Dawn down" })).toBeDisabled();
  });

  it("saves a story note as the author types and keeps the other kinds apart", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/books/b1": detail,
      "GET /studio/books/b1/notes": () =>
        ["plot", "summary", "characters", "world", "research"].map((kind) => ({ kind, body: "" })),
      "PUT /studio/books/b1/notes/plot": () => ({ kind: "plot", body: "x" }),
    });
    at("/library/b1?tab=notes");
    fireEvent.change(await screen.findByLabelText("Plot notes"), {
      target: { value: "A storm, then a wedding." },
    });
    await waitFor(() => expect(calls.some((c) => c.method === "PUT")).toBe(true), {
      timeout: 3000,
    });
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      body: "A storm, then a wedding.",
    });
  });

  it("previews the book a page at a time and turns pages with the arrow keys", async () => {
    const para = (n: number) => Array.from({ length: 200 }, (_, i) => `p${n}w${i}`).join(" ");
    api({
      ...signedIn,
      "GET /studio/books/b1": detail,
      "GET /studio/books/b1/manuscript": () => ({
        title: "The Salt Road",
        subtitle: null,
        sections: [
          {
            id: "s1",
            kind: "chapter",
            number: 1,
            title: "Dusk",
            contentText: `${para(1)}\n\n${para(2)}`,
            wordCount: 400,
          },
        ],
      }),
    });
    at("/library/b1?tab=preview");
    expect(await screen.findByLabelText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Chapter 1")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(await screen.findByLabelText("Page 2 of 2")).toBeInTheDocument();
  });

  it("adds a cover picture without an outside image host, and saves it at once", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/books/b1": detail,
      "POST /studio/uploads/sign": () =>
        new Response(JSON.stringify({ error: "off" }), { status: 503 }),
      "POST /studio/pictures": () => ({ url: "/api/pictures/p1" }),
      "PATCH /studio/books/b1": () => ({}),
    });
    at("/library/b1?tab=settings");
    fireEvent.change(await screen.findByLabelText("Cover picture"), {
      target: { files: [new File(["x"], "c.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        coverStyle: { kind: "image", url: "/api/pictures/p1" },
      }),
    );
    expect(await screen.findByText("Cover saved.")).toBeInTheDocument();
  });

  it("says why when a cover picture cannot be added", async () => {
    api({
      ...signedIn,
      "GET /studio/books/b1": detail,
      "POST /studio/uploads/sign": () =>
        new Response(JSON.stringify({ error: "off" }), { status: 503 }),
      "POST /studio/pictures": () =>
        new Response(JSON.stringify({ error: "That file is not a picture." }), { status: 400 }),
    });
    at("/library/b1?tab=settings");
    const input = await screen.findByLabelText("Cover picture");
    fireEvent.change(input, {
      target: { files: [new File(["x"], "c.png", { type: "image/png" })] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("not a picture");
  });
});

describe("Creative Box and Trash", () => {
  it("keeps an idea and can turn it into a book", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/ideas": () => [
        {
          id: "i1",
          title: "Lighthouse keeper",
          body: { text: "who counts ships" },
          tags: [],
          isFavourite: false,
        },
      ],
      "POST /studio/ideas/i1/promote": () => ({ id: "b9" }),
      "GET /studio/books/b9": () => ({
        ...book({ id: "b9", title: "Lighthouse keeper" }),
        sections: [],
      }),
    });
    at("/ideas");
    expect(await screen.findByText("who counts ships")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Make a book/ }));
    expect(await screen.findByRole("heading", { name: "Lighthouse keeper" })).toBeInTheDocument();
    expect(calls.find((c) => c.url.includes("promote"))?.body).toEqual({ to: "book" });
  });

  it("lists trashed work and restores it", async () => {
    const calls = api({
      ...signedIn,
      "GET /studio/trash": () => ({
        books: [book({ title: "Old draft" })],
        sections: [],
        poems: [],
        ideas: [],
      }),
      "POST /studio/books/b1/restore": () => ({ ok: true }),
    });
    at("/trash");
    fireEvent.click(await screen.findByRole("button", { name: "Restore Old draft" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/restore"))).toBe(true));
  });

  it("says so when the trash is empty", async () => {
    api({
      ...signedIn,
      "GET /studio/trash": () => ({ books: [], sections: [], poems: [], ideas: [] }),
    });
    at("/trash");
    expect(await screen.findByText("Nothing in the trash")).toBeInTheDocument();
  });
});
