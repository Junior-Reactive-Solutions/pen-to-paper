import type { ReactNode } from "react";

export const BTN =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-control border border-sepia-line px-3 py-2 text-small font-medium text-ink hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";
export const BTN_PRIMARY =
  "inline-flex items-center gap-2 whitespace-nowrap rounded-control bg-ink px-3 py-2 text-small font-medium text-paper hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";
export const FIELD =
  "w-full rounded-control border border-sepia-line bg-page px-3 py-2 text-body text-ink placeholder:text-sepia-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
        {children}
      </h1>
      {aside}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-sepia-line p-8 text-center">
      <p className="font-heading text-heading italic text-ink">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-body text-sepia">{children}</p>}
    </div>
  );
}

export function Problem({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <p role="alert" className="text-body text-sepia">
      {message}
    </p>
  );
}
