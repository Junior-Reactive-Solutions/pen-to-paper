import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CrossfadeIcon } from "./CrossfadeIcon";
import { MaskReveal } from "./MaskReveal";

describe("CrossfadeIcon and MaskReveal", () => {
  it("shows the current icon", () => {
    render(
      <CrossfadeIcon iconKey="a">
        <span>first</span>
      </CrossfadeIcon>,
    );
    expect(screen.getByText("first")).toBeInTheDocument();
  });

  it("keeps masked content in the page for readers", () => {
    render(<MaskReveal>Hello</MaskReveal>);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });
});
