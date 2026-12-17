import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OriginMenu } from "./OriginMenu";
import { MotionPrefsProvider } from "./prefs";

const items = (onSelect: () => void) => [
  { id: "novel", label: "Novel", onSelect },
  { id: "poem", label: "Poem", onSelect: () => {} },
];

describe("OriginMenu", () => {
  it("opens from the keyboard and selects an item", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<OriginMenu triggerLabel="New" trigger="New" items={items(onSelect)} />);
    screen.getByRole("button", { name: "New" }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    render(<OriginMenu triggerLabel="New" trigger="New" items={items(() => {})} />);
    screen.getByRole("button", { name: "New" }).focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("flags reduced motion on the menu for the fade-only path", async () => {
    const user = userEvent.setup();
    render(
      <MotionPrefsProvider value={{ reduced: true }}>
        <OriginMenu triggerLabel="New" trigger="New" items={items(() => {})} />
      </MotionPrefsProvider>,
    );
    screen.getByRole("button", { name: "New" }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toHaveAttribute("data-reduced", "true");
  });
});
