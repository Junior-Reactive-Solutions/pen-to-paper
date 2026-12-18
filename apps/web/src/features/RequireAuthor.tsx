import type { ReactNode } from "react";
import { Armchair } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useAccount } from "../lib/session";

/**
 * Studio pages are for the author's account. Visitors are sent to sign in; a signed-in reader is
 * told kindly that this room is the writer's, and pointed back to the books.
 */
export function RequireAuthor() {
  const me = useAccount();
  const location = useLocation();
  if (me.isPending)
    return (
      <Room>
        <p aria-busy="true" className="text-body text-sepia">
          One moment…
        </p>
      </Room>
    );
  if (me.isError)
    return (
      <Room>
        <p className="text-body text-sepia">
          The studio could not be reached. Check your connection.
        </p>
      </Room>
    );
  if (!me.data)
    return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (me.data.role !== "author")
    return (
      <Room>
        <section className="mx-auto max-w-md py-16 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-sepia-wash text-sepia">
            <Icon icon={Armchair} size="lg" weight="duotone" />
          </span>
          <h1 className="mt-4 font-heading text-title font-semibold italic text-ink">
            This room is the writer’s
          </h1>
          <p className="mt-2 text-body text-sepia">
            You are signed in as a reader, {me.data.name}. The studio is where the author writes;
            the finished pages are waiting for you in the library.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-control bg-ink px-5 py-2.5 text-body font-medium text-paper hover:bg-ink-soft"
          >
            Back to the books
          </Link>
        </section>
      </Room>
    );
  return <Outlet />;
}

/** A quiet page of its own for the moments before the studio opens. */
function Room({ children }: { children: ReactNode }) {
  return <main className="desk grid min-h-dvh place-items-center px-6">{children}</main>;
}
