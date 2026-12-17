import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import { setViewportWidth } from "./test/viewport";

beforeEach(() => {
  setViewportWidth(1280);
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
