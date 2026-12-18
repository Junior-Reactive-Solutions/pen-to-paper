import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function renderAt(path: string) {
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

async function fill(email: string, password: string, button = "Sign in") {
  fireEvent.change(await screen.findByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: button }));
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** A small fake API: sign-in and sign-up succeed, and `me` answers as the given account. */
function api(role: "author" | "reader") {
  const account = { id: "u1", email: "a@b.test", name: "Ama", role };
  const fetchMock = vi.fn(async (url: string) => {
    if (url.includes("/account/me")) return json(account);
    if (url.includes("/auth/")) return json({});
    if (url.includes("/studio/books")) return json([]);
    if (url.includes("/public/")) return json([]);
    return json({});
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("Sign in", () => {
  it("sends the details and opens the writer's desk for the author", async () => {
    const fetchMock = api("author");
    renderAt("/sign-in");
    await fill("a@b.test", "long-enough-password");
    await waitFor(() => expect(screen.getByText("The writer’s desk")).toBeInTheDocument());
    const [url, init] = fetchMock.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe("/api/auth/sign-in/email");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "a@b.test",
      password: "long-enough-password",
    });
  });

  it("sends a reader back to the page they came from", async () => {
    api("reader");
    renderAt("/sign-in?next=%2Fread");
    await fill("a@b.test", "long-enough-password");
    expect(await screen.findByRole("heading", { name: "Reading Room" })).toBeInTheDocument();
  });

  it("never follows a next address to another site", async () => {
    api("reader");
    renderAt("/sign-in?next=%2F%2Fevil.test");
    await fill("a@b.test", "long-enough-password");
    expect(
      await screen.findByText(/Keep your place in every book|Welcome back/),
    ).toBeInTheDocument();
  });

  it("explains a wrong password without saying which half was wrong", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 401 })));
    renderAt("/sign-in");
    await fill("a@b.test", "nope-nope-nope");
    expect(await screen.findByRole("alert")).toHaveTextContent("do not match");
  });

  it("says so when the server is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    renderAt("/sign-in");
    await fill("a@b.test", "long-enough-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be reached");
  });

  it("links to registration for someone without an account", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 401)));
    renderAt("/sign-in");
    expect(await screen.findByRole("link", { name: "Create a reader account" })).toHaveAttribute(
      "href",
      expect.stringContaining("/register"),
    );
  });

  it("is not indexed", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 401)));
    renderAt("/sign-in");
    await screen.findByLabelText("Email");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
  });
});

describe("Register", () => {
  it("creates a reader account with a name, email and password", async () => {
    const fetchMock = api("reader");
    renderAt("/register");
    fireEvent.change(await screen.findByLabelText("Your name"), { target: { value: "Ama" } });
    await fill("a@b.test", "long-enough-password", "Create account");
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([u]) => String(u) === "/api/auth/sign-up/email")).toBe(
        true,
      ),
    );
    const call = fetchMock.mock.calls.find(([u]) => String(u) === "/api/auth/sign-up/email")!;
    expect(JSON.parse(String((call as unknown as [string, RequestInit])[1].body))).toEqual({
      name: "Ama",
      email: "a@b.test",
      password: "long-enough-password",
    });
  });

  it("says plainly when the email is already registered", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ code: "USER_ALREADY_EXISTS" }, 422)),
    );
    renderAt("/register");
    fireEvent.change(await screen.findByLabelText("Your name"), { target: { value: "Ama" } });
    await fill("a@b.test", "long-enough-password", "Create account");
    expect(await screen.findByRole("alert")).toHaveTextContent(/already/i);
  });
});
