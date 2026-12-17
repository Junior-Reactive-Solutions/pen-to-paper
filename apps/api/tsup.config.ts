import { defineConfig } from "tsup";

export default defineConfig([
  {
    // Local/Node server
    entry: ["src/server.ts"],
    format: ["esm"],
    target: "node22",
    clean: true,
    sourcemap: true,
    // Bundle workspace packages (they ship TypeScript source); keep real npm deps external.
    noExternal: [/^@ptp\//],
  },
  {
    // Vercel Function: one self-contained file at the repo root's /api/index.js
    entry: { index: "src/vercel.ts" },
    outDir: "../../api",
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
