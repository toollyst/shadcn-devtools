/** Bundles into dist what runs in the browser (the panel, the wrapper around icons) and in the dev server. */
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

// For Node, with everything they need inside. The loader has to be CommonJS.
for (const [format, entry] of [
  ["es", { vite: "src/vite.ts", next: "src/next.ts" }],
  ["cjs", { loader: "src/loader.ts" }],
] as const) {
  await build({
    ...shared,
    ssr: { noExternal: true },
    build: {
      ssr: true, outDir: "dist", emptyOutDir: false, target: "node20", minify: false,
      rolldownOptions: { input: { ...entry }, output: { format, exports: "named", entryFileNames: format === "es" ? "[name].mjs" : "[name].cjs", chunkFileNames: "server-[name].mjs" } },
    },
  })
}
