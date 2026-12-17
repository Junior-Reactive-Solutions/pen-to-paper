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
