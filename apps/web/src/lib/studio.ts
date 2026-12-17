import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./http";
import type { Book, BookDetail, Idea, ManuscriptSection, Note, Trash } from "./types";

export const useBooks = () =>
  useQuery({ queryKey: ["books"], queryFn: () => api<Book[]>("/studio/books") });

export const useBook = (id: string) =>
  useQuery({ queryKey: ["book", id], queryFn: () => api<BookDetail>(`/studio/books/${id}`) });

export const useNotes = (bookId: string) =>
  useQuery({
    queryKey: ["notes", bookId],
    queryFn: () => api<Note[]>(`/studio/books/${bookId}/notes`),
  });

export const useManuscript = (bookId: string) =>
  useQuery({
    queryKey: ["manuscript", bookId],
    queryFn: () =>
      api<{ title: string; subtitle: string | null; sections: ManuscriptSection[] }>(
        `/studio/books/${bookId}/manuscript`,
      ),
    staleTime: 0,
  });

export const useIdeas = () =>
  useQuery({ queryKey: ["ideas"], queryFn: () => api<Idea[]>("/studio/ideas") });
export const useTrash = () =>
  useQuery({ queryKey: ["trash"], queryFn: () => api<Trash>("/studio/trash") });

/** A mutation that refreshes the lists named in `invalidate` when it succeeds. */
export function useAction<V, R = unknown>(
  run: (v: V) => Promise<R>,
  invalidate: readonly (readonly unknown[])[] = [],
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async () => {
      await Promise.all(
        invalidate.map((queryKey) => qc.invalidateQueries({ queryKey: [...queryKey] })),
      );
    },
  });
}
