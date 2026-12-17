import type { Meta, StoryObj } from "@storybook/react-vite";
import { Feather, Heart, Skull } from "@phosphor-icons/react";
import { useState } from "react";
import { PillTabs } from "./PillTabs";
const TABS = [
  { id: "all", label: "All" },
  { id: "romance", label: "Romance", icon: Heart },
  { id: "terror", label: "Terror", icon: Skull },
  { id: "gothic", label: "Gothic", icon: Feather },
];
function Demo() {
  const [v, setV] = useState("all");
  return <PillTabs ariaLabel="Poem genre" tabs={TABS} value={v} onChange={setV} />;
}

const meta: Meta = { title: "Motion Lab/4 Tap pill glide" };
export default meta;

export const Default: StoryObj = {
  render: () => <Demo />,
};
