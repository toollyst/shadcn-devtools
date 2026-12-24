/** Bundles what runs in the browser into dist: the panel, and the wrapper around the app's icons. */
import path from "node:path"
import { build } from "vite"

const root = path.join(import.meta.dirname, "..")
const shared = { root, configFile: false, logLevel: "warn" } as const
const target = "es2022"

await build({
  ...shared,
  build: { outDir: "dist", emptyOutDir: true, target, lib: { entry: "src/client/index.ts", formats: ["es"], fileName: () => "client.js" } },
})
await build({
  ...shared,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    target,
    minify: false,
    lib: { entry: { icon: "src/runtime/icon.ts", swap: "src/runtime/swap.ts" }, formats: ["es"] },
    rolldownOptions: {
      external: ["react"],
      // A client component where the app has server components.
      output: { preserveModules: true, preserveModulesRoot: "src/runtime", entryFileNames: "[name].mjs", banner: (chunk) => (chunk.name.endsWith("swap") ? '"use client";' : "") },
    },
  },
})
