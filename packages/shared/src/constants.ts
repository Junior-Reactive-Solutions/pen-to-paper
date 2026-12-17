/** Local development ports (78xx series). See docs/DECISIONS.md D-001. */
export const PORTS = {
  web: 7800,
  api: 7801,
  storybook: 7806,
  drizzleStudio: 7810,
  postgres: 7832,
} as const;

/** The eight poem genres, in display order. */
export const POEM_GENRES = [
  "romance",
  "terror",
  "wit",
  "gothic",
  "sorrow",
  "dramatic",
  "humorous",
  "emotional",
] as const;
export type PoemGenre = (typeof POEM_GENRES)[number];

export const BOOK_STATUSES = ["outline", "drafting", "revising", "finished", "published"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const SECTION_KINDS = ["prologue", "chapter", "interlude", "epilogue"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const SECTION_STATUSES = ["outline", "draft", "finished", "published"] as const;
export type SectionStatus = (typeof SECTION_STATUSES)[number];

export const VISIBILITIES = ["private", "unlisted", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

/** The five Story Notes every book has. */
export const NOTE_KINDS = ["plot", "summary", "characters", "world", "research"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
