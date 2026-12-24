import fs from "node:fs"
import path from "node:path"

const SKIPPED = /^(node_modules|dist|build|out|public|coverage)$|^\./

function walk(dir: string, take: (file: string) => void) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.test(entry.name)) continue
    const at = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(at, take)
    else take(at)
  }
}

/** The app's own files, and in a workspace those of its shared packages. */
export function projectFiles(root: string) {
  const files: string[] = []
  walk(root, (file) => files.push(file))
  for (let dir = path.dirname(root); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const packed = path.join(dir, "package.json")
    const workspace = fs.existsSync(path.join(dir, "pnpm-workspace.yaml")) || (fs.existsSync(packed) && "workspaces" in JSON.parse(fs.readFileSync(packed, "utf8")))
    if (!workspace) continue
    const packages = path.join(dir, "packages")
    if (fs.existsSync(packages)) walk(packages, (file) => files.push(file))
    break
  }
  return files
}
