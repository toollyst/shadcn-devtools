import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { looks } from "./looks.ts"

export default defineConfig({
  // GitHub Pages serves it under the name of the repository.
  base: process.env.BASE_PATH || "/",
  plugins: [looks(), react(), tailwindcss()],
  resolve: { alias: { "@": `${import.meta.dirname}/src` }, dedupe: ["react", "react-dom"] },
  // Those of the examples that come later, too, so that nothing is made ready while one looks around.
  optimizeDeps: { entries: ["index.html", "src/examples/**/*.tsx"] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    // GitHub Pages gives out 404.html for every address it does not know.
    rolldownOptions: { input: ["index.html", "404.html"].map((page) => `${import.meta.dirname}/${page}`) },
  },
})
