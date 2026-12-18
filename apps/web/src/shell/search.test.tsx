import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function openSearch() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/nowhere"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  return screen.getByRole("combobox", { name: "Search" });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function typeAndWait(box: HTMLElement, text: string) {
  fireEvent.change(box, { target: { value: text } });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(400);
  });
}

describe("Ctrl+K search", () => {
  it("shows grouped results from the API", async () => {
    const found = {
      novels: [{ id: "1", title: "The Salt Road" }],
      chapters: [{ id: "2", title: "Dusk", bookTitle: "The Salt Road" }],
      poems: [],
      ideas: [],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(found), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const box = openSearch();
    await typeAndWait(box, "salt");
    expect(fetchMock).toHaveBeenCalledWith("/api/studio/search?q=salt", expect.anything());
    expect(screen.getByRole("group", { name: "Novels" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Dusk (The Salt Road)" })).toBeInTheDocument();
  });

  it("asks the author to sign in when the API says 401", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 401 })));
    const box = openSearch();
    await typeAndWait(box, "salt");
    expect(screen.getByText("Sign in to search your work")).toBeInTheDocument();
  });

  it("waits for a pause in typing before asking", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const box = openSearch();
    fireEvent.change(box, { target: { value: "s" } });
    fireEvent.change(box, { target: { value: "sa" } });
    fireEvent.change(box, { target: { value: "sal" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
