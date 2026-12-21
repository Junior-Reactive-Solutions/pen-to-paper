import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOKENS, type ShareItem } from "./card";
import { ShareSheet } from "./ShareSheet";

const drawCard = vi.fn(async (_item: ShareItem, bg: string) => ({
  blob: new Blob([bg], { type: "image/png" }),
  average: "#c03030",
}));
vi.mock("./draw", () => ({ drawCard: (i: ShareItem, bg: string) => drawCard(i, bg) }));

const item: ShareItem = {
  kind: "poem",
  title: "The Chapel Path",
  author: "The Author",
  slug: "the-chapel-path",
  url: "https://example.test/read/p/the-chapel-path",
  plain: { fill: TOKENS.ink, text: TOKENS.paper },
  lines: ["The chapel path is overgrown,"],
};

const nav = navigator as unknown as Record<string, unknown>;

describe("ShareSheet", () => {
  beforeEach(() => {
    drawCard.mockClear();
    URL.createObjectURL = vi.fn(() => "blob:card");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    Reflect.deleteProperty(nav, "share");
    Reflect.deleteProperty(nav, "canShare");
  });

  it("opens on Paper and redraws when another background is chosen", async () => {
    render(<ShareSheet item={item} open onClose={() => {}} />);
    expect(await screen.findByTestId("share-preview")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Paper/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByRole("radio").map((r) => r.textContent)).toEqual([
      "Paper",
      "Lamplight",
      "Cover glow",
    ]);
    await userEvent.click(screen.getByRole("radio", { name: /Lamplight/ }));
    await waitFor(() => expect(drawCard).toHaveBeenLastCalledWith(item, "lamplight"));
    expect(screen.getByRole("radio", { name: /Lamplight/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("shares the picture and the link together where the browser can", async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(async () => {});
    nav.share = share;
    nav.canShare = () => true;
    render(<ShareSheet item={item} open onClose={() => {}} />);
    await screen.findByTestId("share-preview");
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    const sent = share.mock.calls[0]![0] as unknown as { files: File[]; text: string };
    expect(sent.files[0]!.name).toBe("the-chapel-path.png");
    expect(sent.text).toContain(item.url);
  });

  it("saves the picture and copies the link where it cannot", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<ShareSheet item={item} open onClose={() => {}} />);
    await screen.findByTestId("share-preview");
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(click).toHaveBeenCalled();
    expect(await screen.findByText("Picture saved and link copied.")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(item.url);
    click.mockRestore();
  });

  it("still offers the link if the card cannot be drawn", async () => {
    drawCard.mockRejectedValueOnce(new Error("no canvas"));
    render(<ShareSheet item={item} open onClose={() => {}} />);
    expect(await screen.findByText(/could not be drawn/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Share" })).toBeDisabled();
  });
});
