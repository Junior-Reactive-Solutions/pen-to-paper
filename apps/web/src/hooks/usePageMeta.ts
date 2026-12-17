import { useEffect } from "react";

interface PageMeta {
  title: string;
  /** Ask search engines to skip this page (studio routes). */
  noindex?: boolean;
}

/** Sets the tab title and, for private pages, a robots noindex tag. Cleans up on leave. */
export function usePageMeta({ title, noindex = false }: PageMeta) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    let tag: HTMLMetaElement | null = null;
    if (noindex) {
      tag = document.createElement("meta");
      tag.name = "robots";
      tag.content = "noindex, nofollow";
      document.head.append(tag);
    }
    return () => {
      document.title = previous;
      tag?.remove();
    };
  }, [title, noindex]);
}
