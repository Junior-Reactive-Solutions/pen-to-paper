import type { BookStatus, NoteKind, SectionKind, SectionStatus, Visibility } from "@ptp/shared";

export interface CoverStyle {
  kind?: "cloth" | "image";
  cloth?: "ink" | "sepia" | "vandyke" | "wash";
  ornament?: "none" | "rule" | "frame" | "nib";
  url?: string;
  /** Print the title over the photograph, as a jacket would. */
  titled?: boolean;
}

export interface Book {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  logline: string | null;
  blurb: string | null;
  genre: string | null;
  tags: string[];
  coverStyle: CoverStyle | null;
  status: BookStatus;
  visibility: Visibility;
  wordCount: number;
  chapterCount?: number;
  updatedAt: string;
  /** Whole shillings for UGX. Null means free. */
  priceCents?: number | null;
  currency?: string | null;
}

export interface SectionSummary {
  id: string;
  kind: SectionKind;
  number: number | null;
  position: number;
  title: string;
  synopsis: string;
  wordCount: number;
  status: SectionStatus;
  version: number;
  isFreePreview?: boolean;
}

export interface BookDetail extends Book {
  sections: SectionSummary[];
}

export interface Idea {
  id: string;
  title: string;
  body: { text?: string } | null;
  tags: string[];
  isFavourite: boolean;
  bookId: string | null;
  poemId: string | null;
}

export interface Note {
  kind: NoteKind;
  body: string;
}

export interface ManuscriptSection {
  id: string;
  kind: SectionKind;
  number: number | null;
  title: string;
  contentText: string;
  wordCount: number;
}

export interface Trash {
  books: Book[];
  sections: { id: string; bookId: string; title: string; kind: SectionKind }[];
  poems: { id: string; title: string }[];
  ideas: Idea[];
}

export interface Poem {
  id: string;
  title: string;
  slug: string;
  genre: import("@ptp/shared").PoemGenre;
  content: unknown;
  contentText: string;
  aesthetic: unknown;
  status: import("@ptp/shared").SectionStatus;
  visibility: Visibility;
  isFavourite: boolean;
  version: number;
  updatedAt: string;
}
