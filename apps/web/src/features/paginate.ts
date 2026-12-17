import type { ManuscriptSection } from "../lib/types";

export interface PreviewPage {
  sectionId: string;
  /** Set on the first page of a chapter, which gets a title and a drop cap. */
  opener: { label: string; title: string } | null;
  paragraphs: string[];
}

const WORDS_PER_PAGE = 250;

function label(s: ManuscriptSection) {
  if (s.kind === "prologue") return "Prologue";
  if (s.kind === "epilogue") return "Epilogue";
  if (s.kind === "interlude") return "Interlude";
  return s.number ? `Chapter ${s.number}` : "Chapter";
}

/** Splits the manuscript into book-sized pages of about 250 words, never mid-paragraph unless one is huge. */
export function paginate(sections: ManuscriptSection[], perPage = WORDS_PER_PAGE): PreviewPage[] {
  const pages: PreviewPage[] = [];
  for (const s of sections) {
    const opener = { label: label(s), title: s.title };
    const paragraphs = s.contentText
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    let current: string[] = [];
    let words = 0;
    let first = true;
    const flush = () => {
      pages.push({ sectionId: s.id, opener: first ? opener : null, paragraphs: current });
      first = false;
      current = [];
      words = 0;
    };
    for (const p of paragraphs) {
      const n = p.split(/\s+/).length;
      if (words > 0 && words + n > perPage) flush();
      if (n > perPage * 1.5) {
        // A very long paragraph is cut at sentence ends so no page overflows.
        const parts = p.match(/[^.!?]+[.!?]*\s*/g) ?? [p];
        let chunk = "";
        for (const part of parts) {
          if (chunk && (chunk + part).split(/\s+/).length > perPage) {
            current.push(chunk.trim());
            flush();
            chunk = "";
          }
          chunk += part;
        }
        if (chunk.trim()) {
          current.push(chunk.trim());
          words += chunk.split(/\s+/).length;
        }
      } else {
        current.push(p);
        words += n;
      }
    }
    if (current.length || first) flush();
  }
  return pages;
}

/** Estimated printed pages for a word count (the brief: words / 250). */
export const estimatePages = (words: number) => Math.max(1, Math.ceil(words / WORDS_PER_PAGE));
