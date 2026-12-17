import { defineConfig } from "tsup";

export default defineConfig([
  {
    // Local/Node server
    entry: { server: "src/server.ts" },
    format: ["esm"],
    target: "node22",
    clean: false,
    sourcemap: true,
    // Bundle workspace packages (they ship TypeScript source); keep real npm deps external.
    noExternal: [/^@ptp\//],
  },
  {
    // Vercel Function bundle: apps/api/dist/vercel.js, re-exported by the committed /api/index.js
    entry: { vercel: "src/vercel.ts" },
    outDir: "dist",
    format: ["esm"],
    target: "node22",
    platform: "node",
    clean: false,
    sourcemap: false,
    noExternal: [/.*/],
    banner: {
      js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
    },
  },
]);
