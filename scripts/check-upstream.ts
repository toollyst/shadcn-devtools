/**
 * Tells whether shadcn-ui/ui has changed what data/ is made from. For us, not for users:
 * the tool itself carries data/ and never asks shadcn.
 *
 *   pnpm upstream           say what is new (exit code 1 when something is)
 *   pnpm upstream --update  also make data/ again from the newest
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const root = path.join(import.meta.dirname, "..")
const ours = JSON.parse(fs.readFileSync(path.join(root, "data/upstream.json"), "utf8"))
const WATCHED = ["/apps/v4/registry/*.ts", "/apps/v4/registry/*.tsx", "/apps/v4/registry/styles/", "/apps/v4/registry/bases/*/ui/", "/apps/v4/registry/new-york-v4/ui/", "/apps/v4/lib/font-definitions.ts", "/packages/registry/src/preset/", "/packages/registry/src/transformers/transform-menu.ts"]

const REPOSITORY = "https://github.com/shadcn-ui/ui.git"
const newest = execFileSync("git", ["ls-remote", REPOSITORY, "HEAD"], { encoding: "utf8" }).split("\t")[0]
if (newest === ours.commit) {
  console.log(`Nothing new: still ${ours.commit.slice(0, 8)}.`)
  process.exit()
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shadcn-ui-"))
const git = (...args: string[]) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" })
try {
  execFileSync("git", ["clone", "-q", "--depth", "1", "--filter=blob:none", "--sparse", REPOSITORY, dir])
  git("sparse-checkout", "set", "--no-cone", ...WATCHED)

  const before = new Map(["components", "looks"].map((name) => [name, fs.readFileSync(path.join(root, `data/${name}.json`), "utf8")]))
  const made = fs.readFileSync(path.join(root, "data/upstream.json"), "utf8")
  execFileSync(process.execPath, [path.join(root, "scripts/build-data.ts"), dir])
  const now = JSON.parse(fs.readFileSync(path.join(root, "data/upstream.json"), "utf8"))

  const added = now.styles.filter((name: string) => !ours.styles.includes(name))
  const gone = ours.styles.filter((name: string) => !now.styles.includes(name))
  const changed = [...before].filter(([name, text]) => fs.readFileSync(path.join(root, `data/${name}.json`), "utf8") !== text).map(([name]) => name)

  if (!changed.length) console.log(`Nothing new: ${now.commit.slice(0, 8)} gives the same data.`)
  else {
    console.log(`shadcn changed since ${ours.commit.slice(0, 8)}: ${changed.join(", ")}`)
    if (added.length) console.log(`New styles: ${added.join(", ")}`)
    if (gone.length) console.log(`Styles gone: ${gone.join(", ")}`)
  }
  if (!process.argv.includes("--update")) {
    for (const [name, text] of before) fs.writeFileSync(path.join(root, `data/${name}.json`), text)
    fs.writeFileSync(path.join(root, "data/upstream.json"), made)
    if (changed.length) process.exitCode = 1
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true })
}
