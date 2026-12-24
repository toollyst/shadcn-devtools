import fs from "node:fs"
import path from "node:path"

/** Where this package lies, with its data and what was built for the browser. */
export function home() {
  for (let dir = import.meta.dirname; ; dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, "data/components.json"))) return dir
    if (dir === path.dirname(dir)) throw new Error("shadcn-devtools: its data is missing")
  }
}
