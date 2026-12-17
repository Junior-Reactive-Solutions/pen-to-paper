import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "@phosphor-icons/react";
import { Icon } from "../Icon";
import { OriginMenu } from "./OriginMenu";
function Demo() {
  const items = ["Novel", "Poem", "Idea", "Chapter"].map((label) => ({
    id: label,
    label,
    onSelect: () => console.log(label),
  }));
  return (
    <div className="flex justify-between">
      <OriginMenu
        triggerLabel="New"
        trigger={
          <>
            <Icon icon={Plus} size="sm" /> New
          </>
        }
        items={items}
      />
      <OriginMenu
        triggerLabel="New (right)"
        trigger={
          <>
            <Icon icon={Plus} size="sm" /> New
          </>
        }
        items={items}
      />
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/7 Origin-aware menu" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
