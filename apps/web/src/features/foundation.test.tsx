import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ManuscriptSection } from "../lib/types";
import { Cover, resolveCover } from "./Cover";
import { estimatePages, paginate } from "./paginate";

const section = (over: Partial<ManuscriptSection>): ManuscriptSection => ({
  id: "s1",
  kind: "chapter",
  number: 1,
  title: "Dusk",
  contentText: "",
  wordCount: 0,
  ...over,
});
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

describe("covers", () => {
  it("makes the same cover for the same title, so a book looks the same every visit", () => {
    expect(resolveCover("The Salt Road", null)).toEqual(resolveCover("The Salt Road", null));
  });

  it("honours a chosen cloth and ornament", () => {
    expect(resolveCover("X", { kind: "cloth", cloth: "sepia", ornament: "rule" })).toMatchObject({
      cloth: "sepia",
      ornament: "rule",
    });
  });

  it("uses an uploaded image when there is one", () => {
    render(<Cover title="Moths" style={{ kind: "image", url: "https://img.test/c.jpg" }} />);
    expect(screen.getByRole("img", { name: "Cover of Moths" })).toHaveAttribute(
      "src",
      "https://img.test/c.jpg",
    );
  });

  it("names an untitled book so it is never blank", () => {
    render(<Cover title="" />);
    expect(screen.getByRole("img", { name: "Cover of Untitled" })).toBeInTheDocument();
  });
});

describe("paginate", () => {
  it("starts each chapter on its own page with an opener", () => {
    const pages = paginate([
      section({ id: "a", title: "One", contentText: "hello" }),
      section({ id: "b", number: 2, title: "Two", contentText: "world" }),
    ]);
    expect(pages.map((p) => p.opener?.label)).toEqual(["Chapter 1", "Chapter 2"]);
  });

  it("labels the prologue and epilogue without numbers", () => {
    const pages = paginate([
      section({ kind: "prologue", number: null, contentText: "x" }),
      section({ id: "e", kind: "epilogue", number: null, contentText: "y" }),
    ]);
    expect(pages.map((p) => p.opener?.label)).toEqual(["Prologue", "Epilogue"]);
  });

  it("breaks a long chapter into pages of about 250 words and keeps every word", () => {
    const text = [words(200), words(200), words(200)].join("\n\n");
    const pages = paginate([section({ contentText: text })]);
    expect(pages.length).toBe(3);
    expect(pages[0]!.opener).not.toBeNull();
    expect(pages[1]!.opener).toBeNull();
    const total = pages
      .flatMap((p) => p.paragraphs)
      .join(" ")
      .split(/\s+/).length;
    expect(total).toBe(600);
  });

  it("still gives an empty chapter a page, so the book shows it", () => {
    expect(paginate([section({ contentText: "" })])).toHaveLength(1);
  });

  it("splits one enormous paragraph without losing words", () => {
    const sentence = `${words(40)}. `;
    const pages = paginate([section({ contentText: sentence.repeat(20) })]);
    expect(pages.length).toBeGreaterThan(2);
    const total = pages
      .flatMap((p) => p.paragraphs)
      .join(" ")
      .split(/\s+/)
      .filter(Boolean).length;
    expect(total).toBe(20 * 40);
  });
});

describe("estimatePages", () => {
  it("is words over 250, rounded up, at least one", () => {
    expect(estimatePages(0)).toBe(1);
    expect(estimatePages(251)).toBe(2);
    expect(estimatePages(500)).toBe(2);
  });
});
