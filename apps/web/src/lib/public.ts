import { useQuery } from "@tanstack/react-query";
import type { PoemGenre } from "@ptp/shared";
import { api } from "./http";
import type { CoverStyle } from "./types";

export interface PublicBook {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  logline: string | null;
  genre: string | null;
  tags: string[];
  coverStyle: CoverStyle | null;
  wordCount: number;
  publishedAt: string | null;
  likes: number;
}
export interface PublicChapterRow {
  id: string;
  kind: "chapter" | "prologue" | "epilogue" | "interlude";
  number: number | null;
  title: string;
  wordCount: number;
}
export interface PublicBookDetail extends PublicBook {
  blurb: string | null;
  chapters: PublicChapterRow[];
}
export interface PublicChapter extends PublicChapterRow {
  content: unknown;
  contentText: string;
  previousId: string | null;
  nextId: string | null;
}
export interface PublicPoem {
  id: string;
  title: string;
  slug: string;
  genre: PoemGenre;
  aesthetic: unknown;
  publishedAt: string | null;
  likes: number;
  content?: unknown;
  contentText?: string;
}
export interface LikeState {
  likes: number;
  liked: boolean;
}
export interface PublicHits {
  novels: { id: string; title: string; slug: string }[];
  chapters: { id: string; title: string; bookTitle: string; bookSlug: string }[];
  poems: { id: string; title: string; slug: string }[];
}

export const usePublicBooks = () =>
  useQuery({ queryKey: ["public", "books"], queryFn: () => api<PublicBook[]>("/public/books") });
export const usePublicPoems = () =>
  useQuery({ queryKey: ["public", "poems"], queryFn: () => api<PublicPoem[]>("/public/poems") });
export const usePublicBook = (slug: string) =>
  useQuery({
    queryKey: ["public", "book", slug],
    queryFn: () => api<PublicBookDetail>(`/public/books/${slug}`),
    retry: false,
  });
export const usePublicChapter = (slug: string, id: string) =>
  useQuery({
    queryKey: ["public", "chapter", slug, id],
    queryFn: () => api<PublicChapter>(`/public/books/${slug}/chapters/${id}`),
    retry: false,
  });
export const usePublicPoem = (slug: string) =>
  useQuery({
    queryKey: ["public", "poem", slug],
    queryFn: () => api<PublicPoem>(`/public/poems/${slug}`),
    retry: false,
  });

export const searchPublic = (q: string, signal?: AbortSignal) =>
  api<PublicHits>(`/public/search?q=${encodeURIComponent(q)}`, { signal });
export const getLike = (type: "book" | "poem", id: string) =>
  api<LikeState>(`/public/likes/${type}/${id}`);
export const setLike = (type: "book" | "poem", id: string, on: boolean) =>
  api<LikeState>(`/public/likes/${type}/${id}`, { method: on ? "PUT" : "DELETE" });
