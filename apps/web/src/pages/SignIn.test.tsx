import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function renderAt(path: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

afterEach(() => vi.unstubAllGlobals());

describe("Sign in", () => {
  it("sends the details and opens the library on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    renderAt("/sign-in");
    fill("a@b.test", "long-enough-password");
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Library" })).toBeInTheDocument(),
    );
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/auth/sign-in/email");
    expect(JSON.parse(init.body)).toEqual({ email: "a@b.test", password: "long-enough-password" });
  });

  it("explains a wrong password without saying which half was wrong", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 401 })));
    renderAt("/sign-in");
    fill("a@b.test", "nope-nope-nope");
    expect(await screen.findByRole("alert")).toHaveTextContent("do not match");
  });

  it("says so when the server is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    renderAt("/sign-in");
    fill("a@b.test", "long-enough-password");
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be reached");
  });

  it("is not indexed", () => {
    renderAt("/sign-in");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
  });
});
