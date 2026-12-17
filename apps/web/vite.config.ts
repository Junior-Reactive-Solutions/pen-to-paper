import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const WEB_PORT = 7800;
const API_PORT = 7801;

// Share cards need absolute URLs. Use SITE_URL if set, else Vercel's production host, else local.
const SITE_URL = (
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : `http://localhost:${WEB_PORT}`)
).replace(/\/$/, "");

const siteUrl = {
  name: "site-url",
  transformIndexHtml: (html: string) => html.replaceAll("__SITE_URL__", SITE_URL),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrl],
  server: {
    port: WEB_PORT,
    strictPort: true, // fail loudly instead of drifting onto another project's port
    host: true, // reachable from a phone on the same Wi-Fi for responsive checks
    proxy: {
      "/api": {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
      },
    },
  },
  preview: { port: WEB_PORT, strictPort: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    globals: true,
    // Several suites render the whole app; under a busy machine the default 5 s is too tight.
    testTimeout: 15000,
  },
});
