import { Link } from "react-router";

export function NotFound() {
  return (
    <section>
      <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
        Page not found
      </h1>
      <p className="mt-3 max-w-xl text-body text-sepia">
        This page isn&apos;t in the studio. It may have moved, or the link has a typo.
      </p>
      <Link
        to="/studio"
        className="mt-6 inline-flex rounded-control bg-ink px-4 py-2 text-small font-medium text-paper hover:bg-ink-soft"
      >
        Go to the studio
      </Link>
    </section>
  );
}
