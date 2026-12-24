/** Bundles the panel into dist/client.js, and the package's own code for Node beside it. */
import path from "node:path"
import { build } from "vite"

const root = path.join(import.meta.dirname, "..")
await build({
  root,
  configFile: false,
  logLevel: "warn",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    lib: { entry: "src/client/index.ts", formats: ["es"], fileName: () => "client.js" },
  },
})
