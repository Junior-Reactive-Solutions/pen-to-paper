import { render, screen } from "@testing-library/react";
import { Books } from "@phosphor-icons/react";
import { describe, expect, it } from "vitest";
import { Icon } from "./Icon";

describe("Icon", () => {
  it("is hidden from screen readers by default and 20px", () => {
    const { container } = render(<Icon icon={Books} />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("width", "20");
  });

  it("becomes a labelled image when given a label", () => {
    render(<Icon icon={Books} label="Library" />);
    expect(screen.getByRole("img", { name: "Library" })).toBeInTheDocument();
  });

  it.each([
    ["sm", "16"],
    ["md", "20"],
    ["lg", "24"],
  ] as const)("size %s is %spx", (size, px) => {
    const { container } = render(<Icon icon={Books} size={size} />);
    expect(container.querySelector("svg")).toHaveAttribute("width", px);
  });
});
