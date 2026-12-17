import type { Preview } from "@storybook/react-vite";
import { createElement } from "react";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/figtree/index.css";
import "@fontsource-variable/literata/index.css";
import "../src/tokens.css";
import "./storybook.css";
import { MotionPrefsProvider } from "../src/motion/prefs";

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: {
        title: "Theme",
        items: [
          { value: "light", title: "Paper (light)" },
          { value: "dark", title: "Lamplight (dark)" },
        ],
        dynamicTitle: true,
      },
    },
    motion: {
      description: "Motion preference",
      toolbar: {
        title: "Motion",
        items: [
          { value: "full", title: "Full motion" },
          { value: "reduced", title: "Reduced motion" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light", motion: "full" },
  decorators: [
    (Story, ctx) => {
      document.documentElement.dataset.theme = ctx.globals.theme as string;
      return createElement(
        MotionPrefsProvider,
        { value: { reduced: ctx.globals.motion === "reduced" } },
        createElement("div", { className: "p-10" }, createElement(Story)),
      );
    },
  ],
  parameters: { layout: "fullscreen" },
};
export default preview;
