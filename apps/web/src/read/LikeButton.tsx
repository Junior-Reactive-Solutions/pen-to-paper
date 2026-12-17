import { LiquidHeart } from "@ptp/ui/motion";
import { useEffect, useState } from "react";
import { getLike, setLike, type LikeState } from "../lib/public";

/** One heart per device. Shows the new count at once and puts it back if the server says no. */
export function LikeButton({
  type,
  id,
  title,
}: {
  type: "book" | "poem";
  id: string;
  title: string;
}) {
  const [state, setState] = useState<LikeState>({ likes: 0, liked: false });
  useEffect(() => {
    let live = true;
    getLike(type, id)
      .then((s) => live && setState(s))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [type, id]);

  return (
    <LiquidHeart
      pressed={state.liked}
      count={state.likes}
      label={`Love ${title || "this work"}`}
      onPressedChange={(next) => {
        const before = state;
        setState({ liked: next, likes: Math.max(0, before.likes + (next ? 1 : -1)) });
        setLike(type, id, next)
          .then(setState)
          .catch(() => setState(before));
      }}
    />
  );
}
