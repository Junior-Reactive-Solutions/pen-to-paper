import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchExpand } from "./SearchExpand";

const groups = [
  { label: "Novels", items: [{ id: "n1", label: "The Long Dusk" }] },
  {
    label: "Poems",
    items: [
      { id: "p1", label: "Ember" },
      { id: "p2", label: "Hollow" },
    ],
  },
];

describe("SearchExpand", () => {
  it("starts as a labelled search button", () => {
    render(<SearchExpand groups={groups} />);
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("expands into a combobox with grouped options", () => {
    render(<SearchExpand groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const box = screen.getByRole("combobox", { name: "Search" });
    expect(box).toHaveAttribute("aria-expanded", "true");
    expect(box).toHaveFocus();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByRole("group", { name: "Poems" })).toBeInTheDocument();
  });

  it("reports typing, moves with arrows and selects with Enter", () => {
    const onQueryChange = vi.fn();
    const onSelect = vi.fn();
    render(<SearchExpand groups={groups} onQueryChange={onQueryChange} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const box = screen.getByRole("combobox");
    fireEvent.change(box, { target: { value: "em" } });
    expect(onQueryChange).toHaveBeenCalledWith("em");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    const second = screen.getAllByRole("option")[1]!;
    expect(box).toHaveAttribute("aria-activedescendant", second.id);
    expect(second).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith("p1");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("collapses on Escape and returns focus to the button", () => {
    render(<SearchExpand groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  });

  it("closes with the X button and clears what was typed", () => {
    const onQueryChange = vi.fn();
    render(<SearchExpand groups={groups} onQueryChange={onQueryChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "em" } });
    fireEvent.click(screen.getByRole("button", { name: "Close search" }));
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(onQueryChange).toHaveBeenLastCalledWith("");
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  });

  it("folds away when someone taps elsewhere", () => {
    render(
      <div>
        <p>Elsewhere</p>
        <SearchExpand groups={groups} />
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.pointerDown(screen.getByRole("combobox"));
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByText("Elsewhere"));
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("offers to clear, not close, when always open", () => {
    render(<SearchExpand groups={groups} alwaysOpen />);
    expect(screen.queryByRole("button", { name: "Close search" })).toBeNull();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "em" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("combobox")).toHaveValue("");
  });

  it("says so when there is nothing to search", () => {
    render(<SearchExpand groups={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByText("Nothing to search yet")).toBeInTheDocument();
  });

  it("stays open when always open", () => {
    render(<SearchExpand groups={[]} alwaysOpen />);
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });
});

describe("SearchExpand panel", () => {
  it("scrolls inside a height limit so a long list never runs off the screen", () => {
    render(<SearchExpand groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const panel = screen.getByRole("listbox").parentElement!;
    expect(panel.className).toContain("overflow-y-auto");
    expect(panel.className).toMatch(/max-h-/);
  });

  it("narrows to one kind of result and back to all", () => {
    render(<SearchExpand groups={groups} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(screen.getByRole("button", { name: "Poems" }));
    expect(screen.getAllByRole("option")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("shows a searching state at once while an answer is on its way", () => {
    render(<SearchExpand groups={[]} busy />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByRole("status", { name: "Searching" })).toBeInTheDocument();
  });

  it("keeps the list in the page flow inside a sheet", () => {
    render(<SearchExpand groups={groups} alwaysOpen />);
    const panel = screen.getByRole("listbox").parentElement!;
    expect(panel.className).not.toContain("absolute");
    expect(panel.className).toContain("overflow-y-auto");
  });
});
