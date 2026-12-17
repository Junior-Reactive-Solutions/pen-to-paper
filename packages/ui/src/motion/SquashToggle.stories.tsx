import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SquashToggle } from "./SquashToggle";
function Demo() {
  const [on, setOn] = useState(false);
  return <SquashToggle checked={on} onCheckedChange={setOn} label="Lamplight (dark theme)" />;
}

const meta: Meta = { title: "Motion Lab/1 Squash toggle" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
