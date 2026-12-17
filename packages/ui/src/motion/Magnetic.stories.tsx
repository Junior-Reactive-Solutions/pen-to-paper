import type { Meta, StoryObj } from "@storybook/react-vite";
import { Magnetic } from "./Magnetic";
function Demo() {
  return (
    <div className="grid h-80 place-items-center">
      <Magnetic>
        <button
          type="button"
          className="rounded-control bg-ink px-6 py-3 text-body font-medium text-paper"
        >
          Open the studio
        </button>
      </Magnetic>
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/3 Magnetic button" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
