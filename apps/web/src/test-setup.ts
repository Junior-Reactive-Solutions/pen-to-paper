import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import { beforeEach } from "vitest";
import { setViewportWidth } from "./test/viewport";

// The first test to open the editor also loads its lazy chunk, which can be slow on a busy machine.
configure({ asyncUtilTimeout: 5000 });

beforeEach(() => {
  setViewportWidth(1280);
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
