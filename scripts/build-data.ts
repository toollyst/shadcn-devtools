/**
 * Makes data/ from a checkout of shadcn-ui/ui (MIT):
 *   node scripts/build-data.ts ../shadcn-ui
 *
 * For every component of every base it runs shadcn's own transformStyle once per
 * style and keeps, for each string of classes, what each style makes of it.
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { createSorter } from "prettier-plugin-tailwindcss/sorter"
import { createStyleMap, transformStyle } from "shadcn/utils"
import { collectSites } from "../src/core/sites.ts"

const checkout = process.argv[2]
if (!checkout) throw new Error("usage: node scripts/build-data.ts <path of shadcn-ui/ui>")
const registry = path.join(checkout, "apps/v4/registry")
const out = path.join(import.meta.dirname, "../data")

// Read from the checkout, so a style or base that shadcn adds comes in by itself.
const named = (file: string) =>
  [...fs.readFileSync(path.join(registry, file), "utf8").matchAll(/^    name: "([^"]+)"/gm)].map((m) => m[1]!)
const STYLES = named("styles.tsx").filter((name) => fs.existsSync(path.join(registry, `styles/style-${name}.css`)))
const BASES = named("bases.ts").filter((name) => fs.existsSync(path.join(registry, `bases/${name}/ui`)))
const drawn = fs.readdirSync(path.join(registry, "styles")).filter((f) => /^style-.+\.css$/.test(f))
if (!STYLES.length || STYLES.length !== drawn.length || !BASES.length) {
  throw new Error(`shadcn changed its layout: styles.tsx names ${STYLES}, the folder holds ${drawn}`)
}
const MARK = /\bsdt-(\d+)\b/

/** What the CLI does to the marks that the registry leaves in, for a default menu. */
function settle(value: string) {
  return value
    .replace(/\bcn-font-heading\b/g, "font-heading")
    .replace(/\bcn-[\w-]+/g, "")
    .replace(/\bsdt-\d+\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

const maps = STYLES.map((name) =>
  createStyleMap(fs.readFileSync(path.join(registry, `styles/style-${name}.css`), "utf8"))
)

// The published components have their classes in the order of shadcn's formatter.
const sorter = await createSorter({
  base: path.join(import.meta.dirname, "../examples/vite"),
  stylesheetPath: "src/index.css",
})

const strings: string[] = []
const ids = new Map<string, number>()
const intern = (value: string) => {
  let id = ids.get(value)
  if (id === undefined) {
    id = strings.push(value) - 1
    ids.set(value, id)
  }
  return id
}

type Row = [scope: string, ...values: number[]]
const bases: Record<string, Record<string, Row[]>> = {}
const report = { sites: 0, appear: [] as string[] }

for (const base of BASES) {
  const files: Record<string, Row[]> = {}
  bases[base] = files
  const dir = path.join(registry, `bases/${base}/ui`)
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx")).sort()) {
    const source = fs.readFileSync(path.join(dir, file), "utf8")
    // A mark of our own in each string keeps the eight results in step with one another.
    const marks = collectSites(source)
    let marked = source
    marks.toReversed().forEach((site, back) => {
      const at = site.end - 1
      marked = `${marked.slice(0, at)} sdt-${marks.length - 1 - back}${marked.slice(at)}`
    })
    const perStyle: Array<Map<string, { scope: string; value: string }>> = []
    for (const styleMap of maps) {
      const result = await transformStyle(marked, { styleMap })
      const found = new Map<string, { scope: string; value: string }>()
      let last = "start"
      for (const site of collectSites(result)) {
        const mark = site.value.match(MARK)?.[1]
        // shadcn puts a new first argument before `cn(variants(), ...)`: name it by its neighbour.
        const key = mark ?? `after:${last}`
        if (mark) last = mark
        found.set(key, { scope: site.scope, value: settle(site.value) })
      }
      perStyle.push(found)
    }
    const keys = new Set(perStyle.flatMap((found) => [...found.keys()]))
    const rows: Row[] = []
    for (const key of keys) {
      const scope = perStyle.map((found) => found.get(key)?.scope).find(Boolean) ?? ""
      const values = perStyle.map((found) => found.get(key)?.value ?? "")
      if (values.every((value) => value === values[0])) continue
      report.sites++
      if (values.some((value) => !value)) {
        report.appear.push(`${base}/${file} ${scope} empty in ${STYLES.filter((_, i) => !values[i]).join(",")}`)
      }
      rows.push([scope, ...values.map(intern)])
    }
    if (rows.length) files[file.replace(/\.tsx$/, "")] = rows
  }
}

fs.mkdirSync(out, { recursive: true })
const sorted = sorter.sortClassAttributes(strings)
fs.writeFileSync(
  path.join(out, "components.json"),
  JSON.stringify({ styles: STYLES, strings: sorted, bases })
)
// Themes and fonts are plain lists: take out the type imports and load them.
async function load(file: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shadcn-devtools-"))
  const copy = path.join(dir, "list.ts")
  const source = fs.readFileSync(path.join(checkout!, "apps/v4", file), "utf8")
  fs.writeFileSync(copy, source.replace(/^import .*$/gm, "type RegistryItem = unknown"))
  try {
    return await import(copy)
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}

type Theme = { name: string; title: string; cssVars: Record<"light" | "dark", Record<string, string>> }
type Font = { name: string; title: string; type: string; import: string; family: string }
const { THEMES } = (await load("registry/themes.ts")) as { THEMES: Theme[] }
const { FONT_DEFINITIONS } = (await load("lib/font-definitions.ts")) as { FONT_DEFINITIONS: Font[] }
fs.writeFileSync(
  path.join(out, "looks.json"),
  JSON.stringify({
    styles: STYLES,
    themes: THEMES.map(({ name, title, cssVars }) => ({ name, title, light: cssVars.light, dark: cssVars.dark })),
    fonts: FONT_DEFINITIONS.map(({ name, title, type }) => ({ name, title, type })),
  })
)

// Which shadcn this is, so that check-upstream.ts can tell when there is a newer one.
const git = (...args: string[]) => execFileSync("git", ["-C", checkout!, ...args], { encoding: "utf8" }).trim()
fs.writeFileSync(
  path.join(out, "upstream.json"),
  JSON.stringify({ commit: git("rev-parse", "HEAD"), date: git("log", "-1", "--format=%cI"), styles: STYLES, bases: BASES }, null, 2) + "\n"
)

console.log(`${report.sites} strings differ between styles; ${report.appear.length} are empty in some style`)
console.log(report.appear.join("\n"))
