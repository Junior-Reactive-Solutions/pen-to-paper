/** Sample work that shows the Reading Room off. Every word here is invented for the purpose. */
export interface DemoChapter {
  kind?: "prologue" | "chapter" | "epilogue";
  title: string;
  synopsis: string;
  /** Paragraphs, separated by blank lines. */
  text: string;
  /** Readers of a priced book may open this one without paying. */
  free?: boolean;
}

export interface DemoBook {
  slug: string;
  title: string;
  subtitle?: string;
  logline: string;
  blurb: string;
  genre: string;
  cover: string;
  /** Whole Uganda shillings. Left out, the book is free. */
  price?: number;
  /** Days ago it was published, so the shelf has an order. */
  age: number;
  chapters: DemoChapter[];
}

export interface DemoPoem {
  slug: string;
  title: string;
  genre: "romance" | "terror" | "wit" | "gothic" | "sorrow" | "dramatic" | "humorous" | "emotional";
  text: string;
  aesthetic: Record<string, unknown>;
  age: number;
}

/** An Unsplash photograph, sized for a cover or a poem card. Free to use under the Unsplash licence. */
export const photo = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
