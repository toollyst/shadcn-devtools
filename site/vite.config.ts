import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { looks } from "./looks.ts"

export default defineConfig({
  // GitHub Pages serves it under the name of the repository.
  base: process.env.BASE_PATH || "/",
  plugins: [looks(), react(), tailwindcss()],
  resolve: { alias: { "@": `${import.meta.dirname}/src` }, dedupe: ["react", "react-dom"] },
  build: { target: "es2022", chunkSizeWarningLimit: 4000 },
})
