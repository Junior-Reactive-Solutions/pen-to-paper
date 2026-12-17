import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProgressButton } from "./ProgressButton";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
function Demo() {
  return (
    <div className="flex gap-4">
      <ProgressButton
        label="Upload cover"
        workingLabel="Uploading"
        onAction={async (report) => {
          for (let p = 0; p <= 100; p += 10) {
            report(p);
            await wait(200);
          }
        }}
      />
      <ProgressButton
        label="Save (fails)"
        onAction={async () => {
          await wait(600);
          throw new Error("offline");
        }}
      />
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/6 Button to progress" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
