import type { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta = { title: "Motion Lab/Welcome" };
export default meta;

export const Welcome: StoryObj = {
  render: () => (
    <div className="p-8">
      <h1 className="font-[family-name:var(--font-display)] text-4xl italic text-ink">
        Motion Lab
      </h1>
      <p className="mt-2 max-w-md text-sepia">
        The 10 signature animations will appear here as they are built.
      </p>
    </div>
  ),
};
