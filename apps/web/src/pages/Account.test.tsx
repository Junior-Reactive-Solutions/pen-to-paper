import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function setup(signedIn = true) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.includes("/account/me") && init?.method === "PATCH") return json({});
      if (url.includes("/account/me"))
        return signedIn
          ? json({ id: "u1", email: "a@b.test", name: "Ama", role: "reader" })
          : json({ error: "x" }, 401);
      if (url.includes("change-password")) return json({});
      return json([]);
    }),
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={["/account"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("Account page", () => {
  it("sends a visitor to sign in", async () => {
    setup(false);
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
  });

  it("saves a new name", async () => {
    const calls = setup();
    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: "Ama O" } });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    await waitFor(() => expect(screen.getByText("Saved.")).toBeTruthy());
    const patch = calls.find((c) => c.init?.method === "PATCH")!;
    expect(JSON.parse(String(patch.init!.body))).toEqual({ name: "Ama O" });
  });

  it("checks the new passwords match before sending anything", async () => {
    const calls = setup();
    fireEvent.change(await screen.findByLabelText("Current password"), {
      target: { value: "oldoldold1" },
    });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "brandnewpass1" } });
    fireEvent.change(screen.getByLabelText("New password again"), {
      target: { value: "different123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText(/do not match/)).toBeTruthy();
    expect(calls.some((c) => c.url.includes("change-password"))).toBe(false);
  });

  it("changes the password and signs other devices out", async () => {
    const calls = setup();
    fireEvent.change(await screen.findByLabelText("Current password"), {
      target: { value: "oldoldold1" },
    });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "brandnewpass1" } });
    fireEvent.change(screen.getByLabelText("New password again"), {
      target: { value: "brandnewpass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText(/Password changed/)).toBeTruthy();
    const sent = JSON.parse(
      String(calls.find((c) => c.url.includes("change-password"))!.init!.body),
    );
    expect(sent).toMatchObject({ newPassword: "brandnewpass1", revokeOtherSessions: true });
  });
});
