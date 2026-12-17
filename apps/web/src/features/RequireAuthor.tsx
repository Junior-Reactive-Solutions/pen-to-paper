import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet } from "react-router";
import { fetchMe } from "../lib/session";

/** Studio pages are for the signed-in author. Anyone else is sent to the sign-in page. */
export function RequireAuthor() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => fetchMe(signal),
    staleTime: 60_000,
  });
  if (me.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        One moment…
      </p>
    );
  if (me.isError)
    return (
      <p className="text-body text-sepia">
        The studio could not be reached. Check your connection.
      </p>
    );
  if (!me.data) return <Navigate to="/sign-in" replace />;
  return <Outlet />;
}
