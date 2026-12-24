/**
 * Writes data/icons: the drawing of each icon in the five libraries of shadcn/ui,
 * under the name Lucide gives it.
 *
 *   node scripts/build-icons.ts <checkout of shadcn-ui> <folder with the packages installed>
 *
 * The folder is made with
 *   npm i --ignore-scripts react@19 react-dom@19 lucide-react @tabler/icons-react \
 *     @phosphor-icons/react @hugeicons/core-free-icons @hugeicons/react @remixicon/react@4.6.0
 * Remix Icon stays at 4.6.0, the line under Apache-2.0: later ones have a licence of their own.
 */
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"

const [checkout, installed] = process.argv.slice(2)
if (!checkout || !installed) throw new Error("Give the checkout of shadcn-ui and the folder with the icon packages.")
const out = path.join(import.meta.dirname, "../data/icons")
const require = createRequire(path.join(path.resolve(installed), "x.js"))
const load = async (name: string) => {
  let file = require.resolve(name)
  // Phosphor's file for require() cannot be read by Node.
  if (name === "@phosphor-icons/react") file = file.replace(".cjs.js", ".es.js")
  const module = await import(pathToFileURL(file).href)
  return { ...module.default, ...module } as Record<string, any>
}

const [react, server, lucide, tabler, phosphor, hugeicons, hugeiconsReact, remixicon] = await Promise.all(
  ["react", "react-dom/server", "lucide-react", "@tabler/icons-react", "@phosphor-icons/react", "@hugeicons/core-free-icons", "@hugeicons/react", "@remixicon/react"].map(load)
) as [any, any, any, any, any, any, any, any]
const { createElement } = react
const { renderToStaticMarkup } = server

const LIBRARIES = {
  lucide: { all: lucide, draw: (icon: any) => createElement(icon) },
  tabler: { all: tabler, draw: (icon: any) => createElement(icon) },
  phosphor: { all: phosphor, draw: (icon: any) => createElement(icon) },
  hugeicons: { all: hugeicons, draw: (icon: any) => createElement(hugeiconsReact.HugeiconsIcon, { icon, strokeWidth: 2 }) },
  remixicon: { all: remixicon, draw: (icon: any) => createElement(icon) },
}
type Library = keyof typeof LIBRARIES
const names = Object.keys(LIBRARIES) as Library[]

/** Lucide's one name for an icon, whichever of its names was used. */
const byIcon = new Map<unknown, string>()
for (const [name, icon] of Object.entries(lucide.icons as object)) byIcon.set(icon, name)
const lucideName = (name: string) => byIcon.get(lucide[name])

// What shadcn itself holds to be the same icon.
const same: Record<string, Partial<Record<Library, string>>> = {}
for (const file of fs.readdirSync(checkout, { recursive: true }) as string[]) {
  if (!file.endsWith(".tsx") || file.includes("node_modules")) continue
  const code = fs.readFileSync(path.join(checkout, file), "utf8")
  for (const [, inside] of code.matchAll(/<IconPlaceholder([^>]*?)\/?>/g)) {
    const given = Object.fromEntries([...inside!.matchAll(/(lucide|tabler|hugeicons|phosphor|remixicon)="([^"]+)"/g)].map((m) => [m[1], m[2]]))
    const name = given.lucide && lucideName(given.lucide)
    if (name) same[name] = { ...given, ...same[name], lucide: name }
  }
}
const official = Object.keys(same).length

// And beyond it, icons that have the very same name.
for (const name of new Set(byIcon.values())) {
  const more: Partial<Record<Library, string>> = { lucide: name }
  if (tabler[`Icon${name}`]) more.tabler = `Icon${name}`
  if (phosphor[`${name}Icon`]) more.phosphor = `${name}Icon`
  if (hugeicons[`${name}Icon`]) more.hugeicons = `${name}Icon`
  const remix = [`Ri${name}Line`, `Ri${name}`].find((other) => remixicon[other])
  if (remix) more.remixicon = remix
  same[name] = { ...more, ...same[name] }
}

const DEFAULTS = /^(xmlns|class|width|height|aria-hidden)$/
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
const known: Record<string, Record<string, string>> = {}
for (const library of names) {
  const { all, draw } = LIBRARIES[library]
  const attributes: string[] = []
  const icons: Record<string, [attributes: number, inside: string]> = {}
  const own: Record<string, string> = (known[library] = {})
  for (const [name, given] of Object.entries(same)) {
    const icon = given[library] && all[given[library]]
    if (!icon) continue
    const [, head, inside] = renderToStaticMarkup(draw(icon)).match(/^<svg([^>]*)>(.*)<\/svg>$/s) ?? []
    if (!inside) throw new Error(`${library}: cannot draw ${given[library]}`)
    const attrs = Object.fromEntries([...head!.matchAll(/([\w:-]+)="([^"]*)"/g)].filter((m) => !DEFAULTS.test(m[1]!)).map((m) => [m[1], m[2]]))
    const key = JSON.stringify(attrs)
    if (!attributes.includes(key)) attributes.push(key)
    icons[name] = [attributes.indexOf(key), inside]
    if (library !== "lucide") own[given[library]!] ??= name
  }
  if (library === "lucide") for (const name of Object.keys(lucide)) if (lucideName(name)) own[name] = lucideName(name)!
  const sorted = Object.fromEntries(Object.entries(icons).sort(([a], [b]) => (a < b ? -1 : 1)))
  fs.writeFileSync(path.join(out, `${library}.json`), JSON.stringify({ attributes: attributes.map((text) => JSON.parse(text)), icons: sorted }))
  console.log(library, Object.keys(icons).length, "icons")
}
fs.writeFileSync(path.join(out, "names.json"), JSON.stringify(known))
console.log(official, "of them matched by shadcn itself")
