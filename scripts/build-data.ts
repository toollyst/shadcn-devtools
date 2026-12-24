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
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads"
import { createSorter } from "prettier-plugin-tailwindcss/sorter"
import { createStyleMap, transformStyle } from "shadcn/utils"
import { collectSites, type Site } from "../src/core/sites.ts"

const checkout: string | undefined = isMainThread ? process.argv[2] : workerData.checkout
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
    .replace(/\bcn-(?!input-otp\b)[\w-]+/g, "") // the published input-otp still has its mark
    .replace(/\bsdt-\d+\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

const maps = STYLES.map((name) =>
  createStyleMap(fs.readFileSync(path.join(registry, `styles/style-${name}.css`), "utf8"))
)

// The bases are done side by side, each by a worker that sends back its rows as text.
type TextRow = [scope: string, slot: string, menu: number, ...values: string[]]
type Done = { files: Record<string, TextRow[]>; appear: string[] }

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

type Found = { scope: string; slot: string; menu: number; value: string }

async function convert(base: string): Promise<Done> {
  const files: Record<string, TextRow[]> = {}
  const appear: string[] = []
  const dir = path.join(registry, `bases/${base}/ui`)
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".tsx")).sort()) {
    const source = fs.readFileSync(path.join(dir, file), "utf8")
    // A mark of our own in each string keeps the results in step with one another.
    const marks = collectSites(source)
    let marked = source
    marks.toReversed().forEach((site, back) => {
      const at = site.end - 1
      marked = `${marked.slice(0, at)} sdt-${marks.length - 1 - back}${marked.slice(at)}`
    })
    const perStyle: Array<Map<string, Found>> = []
    for (const styleMap of maps) {
      const result = await transformStyle(marked, { styleMap })
      const found = new Map<string, Found>()
      let last = "start"
      for (const site of collectSites(result)) {
        const mark = site.value.match(MARK)?.[1]
        // shadcn puts a new first argument before `cn(variants(), ...)`: name it by its neighbour.
        const key = mark ?? `after:${last}`
        if (mark) last = mark
        const menu =
          (site.value.includes("cn-menu-target") ? 1 : 0) + (site.value.includes("cn-menu-translucent") ? 2 : 0)
        found.set(key, { scope: site.scope, slot: site.slot, menu, value: settle(site.value) })
      }
      perStyle.push(found)
    }
    const rows: TextRow[] = []
    for (const key of new Set(perStyle.flatMap((found) => [...found.keys()]))) {
      const one = perStyle.map((found) => found.get(key)).find(Boolean)!
      const values = perStyle.map((found) => found.get(key)?.value ?? "")
      if (values.every((value) => !value)) continue
      if (values.some((value) => !value)) {
        appear.push(`${base}/${file} ${one.scope} empty in ${STYLES.filter((_, i) => !values[i]).join(",")}`)
      }
      rows.push([one.scope, one.slot, one.menu, ...values])
    }
    if (rows.length) files[file.replace(/\.tsx$/, "")] = rows
  }
  return { files, appear }
}

if (!isMainThread) {
  parentPort!.postMessage(await convert(workerData.base))
  process.exit()
}

const done = await Promise.all(
  BASES.map(
    (base) =>
      new Promise<Done>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { checkout, base } })
        worker.on("message", resolve).on("error", reject)
      })
  )
)
// The look from before these styles, so that apps installed in it are known too. Its components
// are written apart from the others: each string is laid beside ours by function, element and turn.
const OLD = "new-york"
const STATES: Record<string, string> = { open: "open", closed: "closed", checked: "checked", unchecked: "unchecked", active: "active" }
const RADIX_VARS: Array<[RegExp, string]> = [
  [/--radix-[a-z-]+-trigger-width/g, "--anchor-width"],
  [/--radix-[a-z-]+-trigger-height/g, "--anchor-height"],
  [/--radix-[a-z-]+-content-available-height/g, "--available-height"],
  [/--radix-[a-z-]+-content-transform-origin/g, "--transform-origin"],
  [/--radix-accordion-content-height/g, "--accordion-panel-height"],
]

function toAnyBase(value: string) {
  value = value.replace(/data-\[state=(\w+)\]/g, (all, state) => (STATES[state] ? `data-${STATES[state]}` : all))
  return RADIX_VARS.reduce((text, [pattern, name]) => text.replace(pattern, name), value)
}

function beside(rows: TextRow[], sites: Site[], base: string) {
  const free = new Map<string, Site[]>()
  for (const site of sites) {
    for (const key of [`${site.scope}|${site.slot}`, site.scope]) free.set(key, [...(free.get(key) ?? []), site])
  }
  const turn = new Map<string, number>()
  for (const row of rows) {
    const [scope, slot] = row
    const exact = `${scope}|${slot}`
    const sameCount = free.get(scope)?.length === rows.filter((other) => other[0] === scope).length
    const key = free.has(exact) ? exact : sameCount ? scope : undefined
    const at = key ? (turn.get(key) ?? 0) : 0
    if (key) turn.set(key, at + 1)
    const value = settle((key && free.get(key)![at]?.value) ?? "")
    // Without a counterpart it stays as in the first style.
    row.push(value ? (base === "radix" ? value : toAnyBase(value)) : (row[3] as string))
  }
}

const oldDir = path.join(registry, "new-york-v4/ui")
if (fs.existsSync(oldDir)) {
  STYLES.push(OLD)
  done.forEach(({ files }, index) => {
    for (const [name, rows] of Object.entries(files)) {
      const file = path.join(oldDir, `${name}.tsx`)
      beside(rows, fs.existsSync(file) ? collectSites(fs.readFileSync(file, "utf8")) : [], BASES[index]!)
    }
  })
}

const bases = Object.fromEntries(
  done.map(({ files }, index) => [
    BASES[index]!,
    Object.fromEntries(
      Object.entries(files).map(([name, rows]) => [
        name,
        rows.map(([scope, slot, menu, ...values]) => [scope, slot, menu, ...values.map(intern)]),
      ])
    ),
  ])
)

const sorter = await createSorter({
  // The published components have their classes in the order of shadcn's formatter.
  base: path.join(import.meta.dirname, "../examples/vite"),
  stylesheetPath: "src/index.css",
})
fs.mkdirSync(out, { recursive: true })
// What the CLI puts in for a translucent menu.
const translucent = fs
  .readFileSync(path.join(checkout, "packages/registry/src/transformers/transform-menu.ts"), "utf8")
  .match(/TRANSLUCENT_CLASSES =\s*"([^"]+)"/)?.[1]
if (!translucent) throw new Error("shadcn changed transform-menu.ts: no translucent classes found")

const sorted = sorter.sortClassAttributes(strings)
fs.writeFileSync(
  path.join(out, "components.json"),
  JSON.stringify({ styles: STYLES, translucent, strings: sorted, bases })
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

// The code that packs a look into a preset code, as shadcn has it.
const preset = fs.readFileSync(path.join(checkout, "packages/registry/src/preset/preset.ts"), "utf8")
fs.mkdirSync(path.join(import.meta.dirname, "../src/vendor"), { recursive: true })
fs.writeFileSync(
  path.join(import.meta.dirname, "../src/vendor/preset.ts"),
  `// @ts-nocheck\n// Copied from shadcn-ui/ui (MIT) by scripts/build-data.ts. Do not edit.\n${preset}`
)

// Which shadcn this is, so that check-upstream.ts can tell when there is a newer one.
const git = (...args: string[]) => execFileSync("git", ["-C", checkout!, ...args], { encoding: "utf8" }).trim()
fs.writeFileSync(
  path.join(out, "upstream.json"),
  JSON.stringify({ commit: git("rev-parse", "HEAD"), date: git("log", "-1", "--format=%cI"), styles: STYLES, bases: BASES }, null, 2) + "\n"
)

const rows = done.flatMap(({ files }) => Object.values(files).flat())
const differ = rows.filter(([, , , ...values]) => values.some((value) => value !== values[0]))
console.log(`${rows.length} strings, ${differ.length} differ between styles`)
for (const line of done.flatMap(({ appear }) => appear)) console.log(line)
