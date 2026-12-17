import type { Meta, StoryObj } from "@storybook/react-vite";
import { HoldToConfirm } from "./HoldToConfirm";
function Demo() {
  return <HoldToConfirm label="delete" onConfirm={() => console.log("confirmed")} />;
}

const meta: Meta = { title: "Motion Lab/2 Hold to confirm" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
