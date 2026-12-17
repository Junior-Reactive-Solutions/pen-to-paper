import { fireEvent, render, screen } from "@testing-library/react";
import { Feather, Heart } from "@phosphor-icons/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { PillTabs } from "./PillTabs";

const TABS = [
  { id: "all", label: "All" },
  { id: "romance", label: "Romance", icon: Heart },
  { id: "gothic", label: "Gothic", icon: Feather },
] as const;

function Harness() {
  const [v, setV] = useState("all");
  return <PillTabs ariaLabel="Genre" tabs={TABS} value={v} onChange={setV} />;
}

describe("PillTabs", () => {
  it("marks one tab selected and gives only it a tab stop", () => {
    render(<Harness />);
    expect(screen.getByRole("tablist", { name: "Genre" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Romance" })).toHaveAttribute("tabindex", "-1");
  });

  it("selects on click", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("tab", { name: "Gothic" }));
    expect(screen.getByRole("tab", { name: "Gothic" })).toHaveAttribute("aria-selected", "true");
  });

  it("moves with arrow keys, Home and End, wrapping around", () => {
    render(<Harness />);
    const list = screen.getByRole("tablist");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Romance" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Romance" })).toHaveFocus();
    fireEvent.keyDown(list, { key: "End" });
    expect(screen.getByRole("tab", { name: "Gothic" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(list, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Gothic" })).toHaveAttribute("aria-selected", "true");
  });
});
