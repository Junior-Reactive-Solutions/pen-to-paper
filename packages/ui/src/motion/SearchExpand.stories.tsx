import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchExpand } from "./SearchExpand";
const groups = [
  { label: "Novels", items: [{ id: "n1", label: "The Long Dusk" }] },
  {
    label: "Poems",
    items: [
      { id: "p1", label: "Ember" },
      { id: "p2", label: "Hollow" },
    ],
  },
  { label: "Ideas", items: [{ id: "i1", label: "A lighthouse that moves" }] },
];
function Demo() {
  return (
    <div className="h-80">
      <SearchExpand groups={groups} />
    </div>
  );
}

const meta: Meta = { title: "Motion Lab/8 Search expand" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
