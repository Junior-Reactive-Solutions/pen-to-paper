import "fake-indexeddb/auto";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { createDraftStore } from "../editor/draftStore";
import { PoemEditor } from "./PoemEditor";
import { MemoryRouter as MR, Route, Routes } from "react-router";

const poem = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  title: "Lamp",
  slug: "lamp",
  genre: "romance",
  content: { text: "line one\nline two" },
  contentText: "line one\nline two",
  aesthetic: null,
  status: "draft",
  visibility: "private",
  isFavourite: false,
  version: 1,
  updatedAt: "2026-01-01",
  ...over,
});
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });

function route(map: Record<string, (init?: RequestInit) => Response>) {
  const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ method, url, body: init?.body ? JSON.parse(init.body as string) : undefined });
      const h = map[`${method} ${url.replace("/api", "").split("?")[0]}`];
      return h ? h(init) : json({ error: "unmocked" }, 404);
    }),
  );
  return calls;
}
const me = {
  "GET /account/me": () => json({ id: "u", email: "a@b.test", name: "A", role: "author" }),
};
afterEach(() => vi.unstubAllGlobals());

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

describe("Poems gallery", () => {
  const list = [poem(), poem({ id: "p2", title: "Crypt", genre: "gothic", contentText: "dust" })];

  it("shows every poem as a postcard with its genre ribbon", async () => {
    route({ ...me, "GET /studio/poems": () => json(list) });
    app("/poems");
    expect(await screen.findByRole("link", { name: "Open Lamp" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Crypt" })).toBeInTheDocument();
  });

  it("filters by genre with the pills", async () => {
    route({ ...me, "GET /studio/poems": () => json(list) });
    app("/poems");
    await screen.findByRole("link", { name: "Open Lamp" });
    fireEvent.click(
      within(screen.getByRole("tablist", { name: "Poem genre" })).getByRole("tab", {
        name: /Gothic/,
      }),
    );
    expect(screen.queryByRole("link", { name: "Open Lamp" })).toBeNull();
    expect(screen.getByRole("link", { name: "Open Crypt" })).toBeInTheDocument();
  });

  it("starts a poem in the chosen genre and opens it", async () => {
    const calls = route({
      ...me,
      "GET /studio/poems": () => json([]),
      "POST /studio/poems": () => json(poem({ id: "new", title: "", genre: "gothic" }), 201),
      "GET /studio/poems/new": () =>
        json(poem({ id: "new", title: "", genre: "gothic", contentText: "", content: null })),
    });
    app("/poems");
    fireEvent.click(await screen.findByRole("tab", { name: /Gothic/ }));
    fireEvent.click(screen.getByRole("button", { name: /New poem/ }));
    expect(await screen.findByLabelText("Poem title")).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ genre: "gothic" });
  });

  it("marks a favourite using the poem's latest version", async () => {
    const calls = route({
      ...me,
      "GET /studio/poems": () => json([poem()]),
      "GET /studio/poems/p1": () => json(poem({ version: 7 })),
      "PATCH /studio/poems/p1": () => json(poem({ isFavourite: true, version: 8 })),
    });
    app("/poems");
    fireEvent.click(await screen.findByRole("button", { name: "Favourite Lamp" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH")).toBe(true));
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      version: 7,
      isFavourite: true,
    });
  });
});

describe("Poem editor", () => {
  function open(map: Record<string, (init?: RequestInit) => Response>) {
    const calls = route(map);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MR initialEntries={["/poems/p1"]}>
          <Routes>
            <Route
              path="/poems/:id"
              element={
                <PoemEditor store={createDraftStore(`p-${Math.random()}`)} syncDelayMs={30} />
              }
            />
          </Routes>
        </MR>
      </QueryClientProvider>,
    );
    return calls;
  }

  it("opens a poem keeping its line breaks", async () => {
    open({ "GET /studio/poems/p1": () => json(poem()) });
    const box = (await screen.findByLabelText("Poem text")) as HTMLTextAreaElement;
    expect(box.value).toBe("line one\nline two");
  });

  it("saves text, genre and look together with the version it read", async () => {
    const calls = open({
      "GET /studio/poems/p1": () => json(poem()),
      "PATCH /studio/poems/p1": () => json(poem({ version: 2 })),
    });
    fireEvent.change(await screen.findByLabelText("Poem text"), {
      target: { value: "new\n\nstanza" },
    });
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH")).toBe(true));
    const body = calls.find((c) => c.method === "PATCH")!.body;
    expect(body).toMatchObject({
      version: 1,
      contentText: "new\n\nstanza",
      content: { text: "new\n\nstanza" },
      genre: "romance",
    });
    expect(body!.aesthetic).toBeTruthy();
  });

  it("sends a changed genre", async () => {
    const calls = open({
      "GET /studio/poems/p1": () => json(poem()),
      "PATCH /studio/poems/p1": () => json(poem({ version: 2, genre: "terror" })),
    });
    fireEvent.click(await screen.findByRole("button", { name: "Terror" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH")).toBe(true));
    expect(calls.find((c) => c.method === "PATCH")!.body!.genre).toBe("terror");
  });

  it("warns when a background picture is hard to read and offers a fix that works", async () => {
    open({
      "GET /studio/poems/p1": () =>
        json(poem({ aesthetic: { background: { kind: "image", url: "https://img.test/a.jpg" } } })),
      "PATCH /studio/poems/p1": () => json(poem({ version: 2 })),
    });
    const status = await screen.findByText(/Hard to read here/);
    expect(status.closest("[data-readable]")).toHaveAttribute("data-readable", "no");
    fireEvent.click(screen.getByRole("button", { name: /Add a (dark|pale) wash/ }));
    await waitFor(() => expect(screen.getByText(/Easy to read/)).toBeInTheDocument());
  });

  it("keeps the words and says so when the network drops", async () => {
    let online = true;
    open({
      "GET /studio/poems/p1": () => json(poem()),
      "PATCH /studio/poems/p1": () => {
        if (!online) throw new TypeError("offline");
        return json(poem({ version: 2 }));
      },
    });
    const box = await screen.findByLabelText("Poem text");
    online = false;
    fireEvent.change(box, { target: { value: "kept safe" } });
    await waitFor(() =>
      expect(document.querySelector("[data-status]")).toHaveAttribute("data-status", "offline"),
    );
    expect((box as HTMLTextAreaElement).value).toBe("kept safe");
  });
});
