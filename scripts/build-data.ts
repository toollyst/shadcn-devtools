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

type Theirs = { scope: string; slot: string; value: string; maybe?: boolean }
const DISPLAY = /(?:^|\s)(?:inline-flex|inline-block|inline-grid|flex|grid|block|table|hidden|contents)(?=\s|$)/
const wordsOf = (value: string) => new Set(value.split(/\s+/).filter(Boolean))
function alike(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0
  let same = 0
  for (const word of a) if (b.has(word)) same++
  return (2 * same) / (a.size + b.size)
}

/**
 * Some draw with `cva` what we have in the component itself. What such a one gives by
 * default is put into the component named like it: tabsTriggerVariants into TabsTrigger.
 */
function unfold(sites: Theirs[], rows: TextRow[]) {
  const ours = new Set(rows.map((row) => row[0].split(".")[0]!))
  // A choice we do not have, such as the size of a badge: its usual one goes into the whole.
  for (const { scope, value } of [...sites]) {
    const [top, kind, choice] = scope.split(".")
    if (kind !== "defaultVariants" || !choice || !ours.has(top!) || rows.some((row) => row[0].startsWith(`${top}.variants.${choice}.`))) continue
    const target = sites.find((site) => site.scope === top)
    if (target) target.value = [target.value, ...sites.filter((site) => site.scope === `${top}.variants.${choice}.${value}`).map((site) => site.value)].join(" ")
  }
  const tops = new Set(sites.map((site) => site.scope.split(".")[0]!).filter((scope) => /^[a-z]\w*Variants$/.test(scope) && !ours.has(scope)))
  for (const top of tops) {
    const name = top[0]!.toUpperCase() + top.slice(1, -"Variants".length)
    let target = sites.find((site) => site.scope === name && !site.slot.startsWith("<")) ?? sites.find((site) => site.scope === name)
    if (!target) {
      const row = rows.find((row) => row[0] === name && !row[1].startsWith("<"))
      if (!row) continue
      target = { scope: name, slot: row[1], value: "" }
      sites.push(target)
    }
    const by = `${top}.defaultVariants.`
    const parts = sites.filter((site) => site.scope === top).map((site) => site.value)
    for (const { scope, value } of sites) {
      if (scope.startsWith(by)) parts.push(...sites.filter((site) => site.scope === `${top}.variants.${scope.slice(by.length)}.${value}`).map((site) => site.value))
    }
    target.value = [...parts, target.value].join(" ")
  }
}

/** Lays the strings of a look by others beside ours: in each function, the most alike together. */
function beside(rows: TextRow[], sites: Theirs[], base: string, official: number, nearest?: number) {
  unfold(sites, rows)
  const pairs: Array<{ row: TextRow; site: Theirs; score: number }> = []
  rows.forEach((row, turn) => {
    const [scope, slot] = row
    const styles = (row.slice(3, 3 + official) as string[]).map(wordsOf)
    const inScope = sites.filter((site) => site.scope === scope)
    inScope.forEach((site, theirTurn) => {
      const tags = slot.startsWith("<") && site.slot.startsWith("<")
      const place = slot === site.slot ? 0.5 : tags ? 0.25 : 0
      const words = wordsOf(site.value)
      const score = Math.max(...styles.map((style) => alike(style, words))) + place
      // One of ours, one of theirs under a name as exact as a variant's: that is it, however drawn.
      const only = scope.includes(".") && inScope.length === 1
      if (only || score >= 0.55 || (slot === site.slot && !slot.startsWith("<"))) pairs.push({ row, site, score: score - Math.abs(turn - theirTurn) * 1e-4 })
    })
  })
  pairs.sort((a, b) => b.score - a.score)
  const found = new Map<TextRow, Theirs>()
  const used = new Set<Theirs>()
  for (const { row, site } of pairs) {
    if (found.has(row) || used.has(site)) continue
    found.set(row, site)
    used.add(site)
  }
  // They may write in ten strings what we have in one: the rest goes with the first of its place.
  // Too few found: it is made another way, and halves of two ways do not make one.
  if (found.size < rows.length * 0.6) found.clear()
  const whole = new Map([...found].map(([row, site]) => [row, [site]]))
  for (const site of sites) {
    if (used.has(site) || site.maybe || site.slot.startsWith("<")) continue
    const row = rows.find((row) => found.has(row) && row[0] === site.scope && row[1] === site.slot)
    if (row) whole.get(row)!.push(site)
  }
  // The mark behind the active tab is an element that ours does not have: the tab itself bears it.
  const mark = sites.filter((site) => site.scope === "TabsIndicator" && !site.maybe).flatMap((site) => site.value.split(/\s+/))
  const worn = mark.map((word) => word.replace("group-data-[variant=default]/tabs-list:", "")).filter((word) => /^(bg|shadow|rounded)-[^:]*$/.test(word))
  for (const row of rows) {
    const parts = whole.get(row)?.sort((a, b) => sites.indexOf(a) - sites.indexOf(b)).map((site) => site.value)
    if (parts && row[0] === "TabsTrigger" && row === rows.find((one) => one[0] === "TabsTrigger")) {
      parts.push(...worn.map((word) => `group-data-[variant=default]/tabs-list:data-[state=active]:${word}`))
    }
    // Next to nothing where ours says a lot: theirs leans on something else, so it goes on top of ours.
    const under = row[3 + (nearest ?? 0)] as string
    const [much, little] = [wordsOf(under).size, wordsOf(parts?.join(" ") ?? "").size]
    const drawn = /(^|\s)(bg|border|rounded|shadow|size|h)-/.test(parts?.join(" ") ?? "")
    if (nearest !== undefined && parts && !drawn && !row[0].includes(".") && much > 8 && little < much / 3) parts.unshift(under)
    // On a <span> here and a <button> there: without a display it would have no size.
    const display = DISPLAY.exec(under)?.[0].trim()
    if (parts && /(^|\s)(size|h)-/.test(parts.join(" ")) && display && !DISPLAY.test(parts.join(" "))) {
      parts.unshift(display, ...under.split(/\s+/).filter((word) => /^(items|justify)-/.test(word) && !parts.join(" ").includes(word.split("-")[0]!)))
    }
    const value = parts && settle(parts.join(" "))
    // Nothing on purpose is not the same as nothing found.
    row.push(value === undefined ? (row[3 + (nearest ?? 0)] as string) : base === "radix" ? value : toAnyBase(value))
  }
  return found.size
}

const oldDir = path.join(registry, "new-york-v4/ui")
if (fs.existsSync(oldDir)) {
  const before = STYLES.push(OLD) - 1
  done.forEach(({ files }, index) => {
    for (const [name, rows] of Object.entries(files)) {
      const file = path.join(oldDir, `${name}.tsx`)
      beside(rows, fs.existsSync(file) ? collectSites(fs.readFileSync(file, "utf8")) : [], BASES[index]!, before)
    }
  })
}

// Looks by others, gathered by gather-community.ts, laid beside ours in the same way. Where a look
// has nothing for a string, the style it comes closest to stands in.
type Others = { name: string; [more: string]: unknown; components: Record<string, Array<[scope: string, slot: string, value: string, maybe?: 1]>> }
const community = path.join(out, "community")
const theirs: Others[] = fs
  .readdirSync(community)
  .filter((file) => file.endsWith(".json") && file !== "themes.json")
  .sort()
  .map((file) => JSON.parse(fs.readFileSync(path.join(community, file), "utf8")))
fs.writeFileSync(
  path.join(out, "others.json"),
  JSON.stringify({
    looks: theirs.map(({ components: _, ...look }) => look),
    themes: JSON.parse(fs.readFileSync(path.join(community, "themes.json"), "utf8")),
  })
)
const words = (value: string) => new Set(value.split(" "))
const OFFICIAL = STYLES.length
for (const { name, components } of theirs) {
  const text = Object.values(components).flat().map((site) => site[2])
  const have = Object.fromEntries(
    Object.entries(components).map(([file, sites]) => [file, sites.map(([scope, slot, value, maybe]) => ({ scope, slot, value, maybe: maybe === 1 }))])
  )
  // Which style of shadcn's did they start from?
  const seen = new Set(text.flatMap((value) => [...words(value)]))
  const close = Array.from({ length: OFFICIAL }, () => 0)
  for (const [file, rows] of Object.entries(done[0]!.files)) {
    if (!components[file]) continue
    for (const row of rows) {
      row.slice(3, 3 + OFFICIAL).forEach((value, style) => {
        const own = words(value as string)
        for (const word of own) if (seen.has(word)) close[style]! += 1 / own.size
      })
    }
  }
  const nearest = close.indexOf(Math.max(...close.slice(0, OFFICIAL)))
  STYLES.push(name)
  let [found, all] = [0, 0]
  done.forEach(({ files }, index) => {
    for (const [file, rows] of Object.entries(files)) {
      const sites = (have[file] ?? []).map((site) => ({ ...site }))
      const count = beside(rows, sites, BASES[index]!, OFFICIAL, nearest)
      if (index === 0 && sites.length) [found, all] = [found + count, all + rows.length]
    }
  })
  console.log(`${name}: closest to ${STYLES[nearest]}, ${Math.round((found / all) * 100)}% of the strings of its ${Object.keys(components).length} components found`)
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
  JSON.stringify({ styles: STYLES, official: OFFICIAL, translucent, strings: sorted, bases })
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
    styles: STYLES.slice(0, OFFICIAL),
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
  JSON.stringify({ commit: git("rev-parse", "HEAD"), date: git("log", "-1", "--format=%cI"), styles: STYLES.slice(0, OFFICIAL), bases: BASES }, null, 2) + "\n"
)

const rows = done.flatMap(({ files }) => Object.values(files).flat())
const differ = rows.filter(([, , , ...values]) => values.some((value) => value !== values[0]))
console.log(`${rows.length} strings, ${differ.length} differ between styles`)
for (const line of done.flatMap(({ appear }) => appear)) console.log(line)
