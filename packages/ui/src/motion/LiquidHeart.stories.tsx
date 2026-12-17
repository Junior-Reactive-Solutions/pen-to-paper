import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { LiquidHeart } from "./LiquidHeart";
function Demo() {
  const [on, setOn] = useState(false);
  return (
    <LiquidHeart pressed={on} onPressedChange={setOn} label="Love this poem" count={on ? 13 : 12} />
  );
}

const meta: Meta = { title: "Motion Lab/10 Liquid heart" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
