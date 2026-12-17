import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SkeletonBlock, SkeletonHandoff } from "./SkeletonHandoff";
function Demo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="max-w-sm space-y-4">
      <button
        type="button"
        onClick={() => setLoading((l) => !l)}
        className="rounded-control border border-sepia-line px-3 py-1.5 text-small text-sepia"
      >
        {loading ? "Load the content" : "Show the skeleton again"}
      </button>
      <SkeletonHandoff
        loading={loading}
        skeleton={
          <div className="flex gap-4">
            <SkeletonBlock className="aspect-[2/3] w-28" />
            <div className="flex-1 space-y-3 pt-2">
              <SkeletonBlock className="h-5 w-3/4" />
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-4 w-2/3" />
            </div>
          </div>
        }
      >
        <div className="flex gap-4">
          <div className="grid aspect-[2/3] w-28 place-items-center rounded-control bg-ink font-heading text-paper italic">
            The Long Dusk
          </div>
          <div className="flex-1 space-y-3 pt-2">
            <p className="text-heading font-heading italic text-ink">The Long Dusk</p>
            <p className="text-small text-sepia">A novel in twelve chapters.</p>
            <p className="text-small text-sepia-muted">On the desk</p>
          </div>
        </div>
      </SkeletonHandoff>
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/5 Skeleton handoff" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
