import "fake-indexeddb/auto";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDraftStore } from "../editor/draftStore";
import { WritePage } from "./WritePage";

const section = (over: Record<string, unknown> = {}) => ({
  id: "c1",
  title: "Dusk",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "The moths gathered." }] }],
  },
  contentText: "The moths gathered.",
  version: 1,
  ...over,
});
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function open(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal("fetch", fetchMock);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/studio/chapters/c1"]}>
        <Routes>
          <Route
            path="/studio/chapters/:id"
            element={<WritePage store={createDraftStore(`w-${Math.random()}`)} syncDelayMs={50} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("Write page", () => {
  it("opens the chapter from the server and shows it as saved", async () => {
    open(vi.fn().mockResolvedValue(reply(200, section())));
    expect(await screen.findByDisplayValue("Dusk")).toBeInTheDocument();
    expect(await screen.findByText("The moths gathered.")).toBeInTheDocument();
    expect(document.querySelector("[data-status]")!).toHaveAttribute("data-status", "saved");
  });

  it("saves a title change to the server with the version it read", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(200, section()))
      .mockResolvedValue(reply(200, section({ title: "Nightfall", version: 2 })));
    open(fetchMock);
    const title = await screen.findByDisplayValue("Dusk");
    fireEvent.change(title, { target: { value: "Nightfall" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [url, init] = fetchMock.mock.calls[1]!;
    expect(url).toBe("/api/studio/sections/c1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toMatchObject({ version: 1, title: "Nightfall" });
    await waitFor(() =>
      expect(document.querySelector("[data-status]")!).toHaveAttribute("data-status", "saved"),
    );
  });

  it("says the words are safe on this device when the network drops", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(200, section()))
      .mockRejectedValue(new TypeError("offline"));
    open(fetchMock);
    fireEvent.change(await screen.findByDisplayValue("Dusk"), { target: { value: "Nightfall" } });
    await waitFor(() =>
      expect(document.querySelector("[data-status]")!).toHaveAttribute("data-status", "offline"),
    );
    expect(document.querySelector("[data-status]")!).toHaveTextContent("Kept safe on this device");
    expect(screen.getByDisplayValue("Nightfall")).toBeInTheDocument();
  });

  it("offers both versions on a conflict and overwrites nothing by itself", async () => {
    const theirs = section({ title: "From the phone", version: 4 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(200, section()))
      .mockResolvedValueOnce(reply(409, { error: "changed", current: theirs }))
      .mockResolvedValue(reply(200, section({ title: "Nightfall", version: 5 })));
    open(fetchMock);
    fireEvent.change(await screen.findByDisplayValue("Dusk"), { target: { value: "Nightfall" } });
    expect(await screen.findByText(/was changed on another device/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Keep my version" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(JSON.parse(fetchMock.mock.calls[2]![1].body)).toMatchObject({
      version: 4,
      title: "Nightfall",
    });
    await waitFor(() => expect(screen.queryByText(/was changed on another device/i)).toBeNull());
  });

  it("switches to the other version when asked", async () => {
    const theirs = section({ title: "From the phone", version: 4 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(200, section()))
      .mockResolvedValueOnce(reply(409, { error: "changed", current: theirs }));
    open(fetchMock);
    fireEvent.change(await screen.findByDisplayValue("Dusk"), { target: { value: "Nightfall" } });
    fireEvent.click(await screen.findByRole("button", { name: "Use the other version" }));
    expect(await screen.findByDisplayValue("From the phone")).toBeInTheDocument();
  });

  it("asks the author to sign in when there is no session and nothing saved locally", async () => {
    open(vi.fn().mockResolvedValue(reply(401, { error: "Please sign in." })));
    const link = await screen.findByRole("link", { name: "Sign in" });
    expect(link).toHaveAttribute("href", "/sign-in");
  });
});
