import type { Meta, StoryObj } from "@storybook/react-vite";
import { motion } from "motion/react";
import { useVelocityTilt } from "./useVelocityTilt";
function Demo() {
  const tilt = useVelocityTilt();
  return (
    <div className="grid h-80 place-items-center">
      <motion.div
        drag
        dragSnapToOrigin
        dragElastic={0.2}
        {...tilt.handlers}
        style={{ ...tilt.style, perspective: 600 }}
        className="grid aspect-[2/3] w-36 cursor-grab place-items-center rounded-control bg-ink p-4 text-center font-heading text-heading italic text-paper active:cursor-grabbing"
      >
        Drag me
      </motion.div>
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/9 Velocity tilt" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
