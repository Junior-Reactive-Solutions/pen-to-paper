import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { RichText } from "../features/RichText";
import { DEFAULT_PREFS, normalisePrefs, readProgress, saveProgress, scopeOf } from "./reader";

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
  likes: 3,
  chapters: [
    { id: "c1", kind: "chapter", number: 1, title: "Dust", wordCount: 600 },
    { id: "c2", kind: "chapter", number: 2, title: "Salt", wordCount: 600 },
  ],
};
const chapter = (id: string, next: string | null, prev: string | null) => ({
  id,
  kind: "chapter",
  number: id === "c1" ? 1 : 2,
  title: id === "c1" ? "Dust" : "Salt",
  wordCount: 600,
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "She *walked*.", marks: [{ type: "italic" }] }],
      },
    ],
  },
  contentText: "She walked.",
  nextId: next,
  previousId: prev,
});

function serve(map: Record<string, () => Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url.replace("/api", "").split("?")[0]}`;
      return (map[key] ?? (() => json({ error: "nope" }, 404)))();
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
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as never;
});
afterEach(() => vi.unstubAllGlobals());

describe("RichText", () => {
  it("draws marks and keeps safe links", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "bold", marks: [{ type: "bold" }] },
            {
              type: "text",
              text: " site",
              marks: [{ type: "link", attrs: { href: "https://ok.test" } }],
            },
          ],
        },
      ],
    };
    const { container } = render(<RichText doc={doc} fallback="" />);
    expect(container.querySelector("strong")?.textContent).toBe("bold");
    expect(container.querySelector("a")?.getAttribute("href")).toBe("https://ok.test");
    expect(container.querySelector("a")?.getAttribute("rel")).toContain("noopener");
  });
  it("drops a script link but keeps its words", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "click",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
          ],
        },
      ],
    };
    const { container } = render(<RichText doc={doc} fallback="" />);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toBe("click");
  });
  it("never draws unknown nodes as markup", () => {
    const doc = {
      type: "doc",
      content: [{ type: "scriptTag", content: [{ type: "text", text: "<img src=x onerror=1>" }] }],
    };
    const { container } = render(<RichText doc={doc} fallback="" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img");
  });
  it("falls back to the plain text when there is no document", () => {
    const { container } = render(<RichText doc={null} fallback={"one\n\ntwo"} />);
    expect(container.querySelectorAll("p")).toHaveLength(2);
  });
});

describe("reader preferences", () => {
  it("repairs bad saved values", () => {
    expect(normalisePrefs({ theme: "neon", size: 9 })).toEqual(DEFAULT_PREFS);
    expect(normalisePrefs({ theme: "night", size: 3 })).toEqual({ theme: "night", size: 3 });
  });
  it("wears Lamplight only for Night", () => {
    expect([scopeOf("paper"), scopeOf("sepia"), scopeOf("night")]).toEqual([
      "light",
      "light",
      "dark",
    ]);
  });
  it("remembers where a reader stopped, kept within 0 to 1", () => {
    saveProgress("a", { chapterId: "c1", at: 4 });
    expect(readProgress("a")).toEqual({ chapterId: "c1", at: 1 });
    expect(readProgress("missing")).toBeNull();
  });
});

describe("Reading Room", () => {
  it("lists novels and switches to poems with a mood filter", async () => {
    serve({
      "GET /public/books": () => json([{ ...book, chapters: undefined }]),
      "GET /public/poems": () =>
        json([
          {
            id: "p1",
            title: "Lamp",
            slug: "lamp",
            genre: "romance",
            aesthetic: null,
            contentText: "a\nb",
            likes: 0,
            publishedAt: null,
          },
          {
            id: "p2",
            title: "Crypt",
            slug: "crypt",
            genre: "gothic",
            aesthetic: null,
            contentText: "c",
            likes: 0,
            publishedAt: null,
          },
        ]),
    });
    app("/read");
    expect(await screen.findByRole("link", { name: /The Salt Road/ })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road",
    );
    fireEvent.click(screen.getByRole("tab", { name: "Poems" }));
    expect(await screen.findByRole("link", { name: "Read Lamp" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Gothic/ }));
    expect(screen.queryByRole("link", { name: "Read Lamp" })).toBeNull();
    expect(screen.getByRole("link", { name: "Read Crypt" })).toBeInTheDocument();
  });

  it("shows a book with its chapters and a start button", async () => {
    serve({
      "GET /public/books/the-salt-road": () => json(book),
      "GET /public/likes/book/b1": () => json({ likes: 3, liked: false }),
    });
    app("/read/n/the-salt-road");
    expect(await screen.findByRole("heading", { name: "The Salt Road" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start reading" })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road/c1",
    );
    expect(screen.getByRole("link", { name: /Salt/ })).toBeInTheDocument();
  });

  it("offers to continue where the reader stopped", async () => {
    saveProgress("the-salt-road", { chapterId: "c2", at: 0.4 });
    serve({
      "GET /public/books/the-salt-road": () => json(book),
      "GET /public/likes/book/b1": () => json({ likes: 3, liked: false }),
    });
    app("/read/n/the-salt-road");
    expect(await screen.findByRole("link", { name: "Continue reading" })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road/c2",
    );
  });

  it("says so, kindly, when a book is not published", async () => {
    serve({});
    app("/read/n/secret");
    expect(await screen.findByText("This book is not on the shelf")).toBeInTheDocument();
  });

  it("reads a chapter, changes the page colour and remembers it", async () => {
    serve({
      "GET /public/books/the-salt-road": () => json(book),
      "GET /public/books/the-salt-road/chapters/c1": () => json(chapter("c1", "c2", null)),
    });
    const { container } = app("/read/n/the-salt-road/c1");
    expect(await screen.findByRole("heading", { name: "Dust" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Next chapter/ })).toHaveAttribute(
      "href",
      "/read/n/the-salt-road/c2",
    );
    fireEvent.click(screen.getByRole("button", { name: /Reading settings/ }));
    fireEvent.click(screen.getByRole("tab", { name: "Night" }));
    await waitFor(() =>
      expect(container.querySelector("[data-reader]")).toHaveAttribute("data-scope", "dark"),
    );
    expect(JSON.parse(localStorage.getItem("ptp-reader")!).theme).toBe("night");
  });

  it("grows the text and stops at the largest size", async () => {
    serve({
      "GET /public/books/the-salt-road": () => json(book),
      "GET /public/books/the-salt-road/chapters/c2": () => json(chapter("c2", null, "c1")),
    });
    app("/read/n/the-salt-road/c2");
    await screen.findByRole("heading", { name: "Salt" });
    fireEvent.click(screen.getByRole("button", { name: /Reading settings/ }));
    const larger = screen.getByRole("button", { name: "Larger" });
    fireEvent.click(larger);
    fireEvent.click(larger);
    expect(larger).toBeDisabled();
    expect(screen.getByRole("link", { name: /back to the book/ })).toBeInTheDocument();
  });

  it("hearts a poem once and shows the new count at once", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const k = `${init?.method ?? "GET"} ${url.replace("/api", "")}`;
        calls.push(k);
        if (k === "GET /public/poems/lamp")
          return json({
            id: "p1",
            title: "Lamp",
            slug: "lamp",
            genre: "romance",
            aesthetic: null,
            contentText: "a",
            likes: 2,
          });
        if (k === "GET /public/likes/poem/p1") return json({ likes: 2, liked: false });
        if (k === "PUT /public/likes/poem/p1") return json({ likes: 3, liked: true });
        return json({}, 404);
      }),
    );
    app("/read/p/lamp");
    fireEvent.click(await screen.findByRole("button", { name: "Love Lamp" }));
    await waitFor(() => expect(calls).toContain("PUT /public/likes/poem/p1"));
    expect(await screen.findByText("3")).toBeInTheDocument();
  });
});

describe("old address", () => {
  it("sends /reading-room to /read", async () => {
    serve({ "GET /public/books": () => json([]) });
    app("/reading-room");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Reading Room" }),
    ).toBeInTheDocument();
  });
});
