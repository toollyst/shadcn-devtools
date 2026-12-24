/**
 * Looks and themes by others, for data/community. By hand, when we want to take over theirs anew:
 *
 *   node scripts/gather-community.ts <checkout of tweakcn> && pnpm data <checkout of shadcn-ui>
 *
 * What comes from outside is only read, never run: components through a parser, for their
 * classes, and CSS through another, for its variables and rules. Anything that would load
 * something from an address is left out. Only what is under a licence that lets us is listed.
 */
import { parseExpression } from "@babel/parser"
import type { ObjectExpression } from "@babel/types"
import fs from "node:fs"
import path from "node:path"
import postcss, { type AtRule, type ChildNode, type Container } from "postcss"
import { collectSites } from "../src/core/sites.ts"

type Vars = Record<string, string>
type Source = { name: string; title: string; site: string; items: string; repo: string; looks: string[]; /** Drawn in a way of their own, that does not fit our elements. */ skip?: string[] }
const SOURCES: Source[] = [
  { name: "brut-ui", title: "Brut UI", site: "https://www.brut-ui.site", items: "https://www.brut-ui.site/r/{name}.json", repo: "devkit-labs/brut-ui", looks: ["base"] },
  { name: "neobrutal-ui", title: "Neobrutal UI", site: "https://neobrutal-ui.andongmin.com", items: "https://neobrutal-ui.andongmin.com/r/{name}.json", repo: "andongmin94/neobrutal-ui", looks: ["neobrutal-ui"] },
  { name: "materialcn", title: "materialcn", site: "https://github.com/guillermo-rebolledo/materialcn", items: "https://guillermo-rebolledo.github.io/materialcn/r/{name}.json", repo: "guillermo-rebolledo/materialcn", looks: ["materialcn-theme"], skip: ["slider", "progress"] },
  { name: "herocn", title: "herocn", site: "https://herocn.dev", items: "https://herocn.dev/r/{name}.json", repo: "Maqed/herocn", looks: ["style"] },
  { name: "sortui", title: "SortUI", site: "https://sortui.dev", items: "https://sortui.dev/r/{name}.json", repo: "sortui/ui", looks: ["theme"] },
  { name: "blode", title: "Blode", site: "https://blode.co/ui", items: "https://blode.co/ui/r/{name}.json", repo: "mblode/ui", looks: ["ui"], skip: ["checkbox"] },
  { name: "uiable", title: "Uiable", site: "https://uiable.com", items: "https://uiable.com/r/{name}.json", repo: "codedthemes/uiable", looks: ["uiable-preset-2"] },
  { name: "vectorstudio", title: "VectorStudio", site: "https://github.com/vectorstudio-ir/ui", items: "https://raw.githubusercontent.com/vectorstudio-ir/ui/develop/public/r/{name}.json", repo: "vectorstudio-ir/ui", looks: ["globals"] },
  { name: "glasscn", title: "glasscn", site: "https://glasscn-components.vercel.app", items: "https://glasscn-components.vercel.app/r/{name}.json", repo: "kostyniuk/glasscn-components", looks: [] },
  { name: "ui95", title: "ui95", site: "https://ui95.dev", items: "https://ui95.dev/r/{name}.json", repo: "Roho7/ui95", looks: ["theme"], skip: ["avatar"] },
]

const tweakcn = process.argv[2]
if (!tweakcn) throw new Error("usage: node scripts/gather-community.ts <checkout of tweakcn>")
const root = path.join(import.meta.dirname, "..")
const out = path.join(root, "data/community")
const ours = JSON.parse(fs.readFileSync(path.join(root, "data/components.json"), "utf8"))
const names = [...new Set(Object.values(ours.bases as Record<string, object>).flatMap((files) => Object.keys(files)))]

async function get(url: string) {
  for (let turn = 0; turn < 2; turn++) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) })
      if (answer.ok) return await answer.text()
      if (answer.status === 404) return
    } catch {}
  }
}

/** At most this many at once, so as not to be a burden to anybody. */
async function each<T>(items: T[], work: (item: T) => Promise<void>, atOnce = 12) {
  const left = [...items]
  await Promise.all(Array.from({ length: atOnce }, async () => {
    for (let item = left.shift(); item !== undefined; item = left.shift()) await work(item)
  }))
}

/** `css` of a registry item, as text. */
type CssObject = { [key: string]: string | CssObject }
const cssText = (css: CssObject): string =>
  Object.entries(css)
    .map(([key, value]) =>
      typeof value === "string" ? (value ? `${key}: ${value};` : `${key};`) : Object.keys(value).length || !key.startsWith("@") ? `${key} { ${cssText(value)} }` : `${key};`
    )
    .join("\n")

// A picture written out in the CSS itself (data:) loads nothing.
const LOADS = /url\((?!\s*["']?data:)|image-set\(|@import|expression\(|javascript:/i
type Sheet = { light: Vars; dark: Vars; theme: Vars; css: string }

function readCss(text: string, into: Sheet) {
  const vars = (node: Container, to: Vars) =>
    node.each((child) => {
      if (child.type === "decl" && child.prop.startsWith("--") && !LOADS.test(child.value)) to[child.prop.slice(2)] ??= child.value.replace(/\s+/g, " ")
    })
  /** Takes out variables of the page as a whole; true when that is all a rule is for. */
  const root = (node: ChildNode) => {
        if (node.type !== "rule") return false
        const plain = node.selectors
        // Other palettes of the same author, chosen by an attribute, are not what is shown.
        if (plain.some((one) => one === ":root" || one === "html")) vars(node, into.light)
        if (plain.some((one) => one === ".dark" || one === ":root.dark")) vars(node, into.dark)
        if (!plain.every((one) => /^(:root|\.dark|\[data-[^\]]*\])/.test(one))) return false
        node.each((child) => {
          if (child.type !== "decl" || child.prop.startsWith("--")) child.remove()
        })
        return !node.nodes.length || plain.every((one) => one.startsWith("[data-"))
  }
  const take = (nodes: ChildNode[]) => {
    for (const node of nodes) {
      if (node.type === "comment" || node.type === "decl" || root(node)) continue
      if (node.type === "atrule") {
        const { name } = node as AtRule
        if (["import", "custom-variant", "source", "config", "plugin", "tailwind", "font-face", "charset", "reference"].includes(name)) continue
        if (name === "theme") {
          vars(node as AtRule, into.theme)
          take(((node as AtRule).nodes ?? []).filter((child) => child.type === "atrule"))
          continue
        }
        // Light or dark is a class here, not a wish of the system.
        if (name === "media" && /prefers-color-scheme/.test((node as AtRule).params)) continue
        if (name === "layer") for (const child of [...((node as AtRule).nodes ?? [])]) if (root(child)) child.remove()
      }
      ;(node as Container).walkDecls?.((decl) => {
        if (LOADS.test(decl.value)) decl.remove()
      })
      const rule = node.toString()
      if (!into.css.includes(rule)) into.css += `${rule}\n`
    }
  }
  take(postcss.parse(text).nodes)
}

const own = (value: string) => value.match(/^\s*["']?([\w ]+?)["']?\s*(,|$)/)?.[1]?.replace(/ Variable$/, "")
const onGoogle = new Map<string, Promise<boolean>>()
const isOnGoogle = (font: string) => {
  if (!onGoogle.has(font)) onGoogle.set(font, get(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}`).then(Boolean))
  return onGoogle.get(font)!
}
const GENERIC = /^(ui-|system-ui|sans-serif|serif|monospace|inherit|Georgia|Arial|Helvetica|Menlo|Segoe)/
async function fontsOf(vars: Vars) {
  const found = new Set<string>()
  for (const [name, value] of Object.entries(vars)) {
    if (!/^font-(sans|heading|mono|serif|pixel|display|body)$/.test(name)) continue
    vars[name] = value.replace(/ Variable(?=["'])/g, "")
    const font = own(value)
    if (font && !GENERIC.test(font) && !value.startsWith("var(") && (await isOnGoogle(font))) found.add(font)
  }
  return [...found]
}

fs.mkdirSync(out, { recursive: true })
const licences: string[] = []

await each(SOURCES, async (source) => {
  const licence = await get(`https://raw.githubusercontent.com/${source.repo}/HEAD/LICENSE`) ?? await get(`https://raw.githubusercontent.com/${source.repo}/HEAD/LICENSE.md`)
  if (!licence || !/MIT License|Permission is hereby granted, free of charge/i.test(licence)) return console.warn(`${source.name}: no MIT licence found, left out`)

  const sheet: Sheet = { light: {}, dark: {}, theme: {}, css: "" }
  const components: Record<string, Array<[string, string, string]>> = {}
  const item = async (name: string) => {
    const text = await get(source.items.replace("{name}", name))
    try {
      return text ? JSON.parse(text) : undefined
    } catch {}
  }
  const style = (from: any) => {
    for (const mode of ["light", "dark", "theme"] as const) {
      for (const [name, value] of Object.entries((from.cssVars?.[mode] ?? {}) as Vars)) if (!LOADS.test(value)) sheet[mode][name.replace(/^--/, "")] ??= value
    }
    if (from.css) readCss(cssText(from.css), sheet)
    for (const file of from.files ?? []) if (/\.css$/.test(file.path ?? "") && file.content) readCss(file.content, sheet)
  }
  for (const name of source.looks) style((await item(name)) ?? {})
  let dropped = 0
  const items = new Map<string, any>()
  await each(names, async (name) => void items.set(name, await item(name)), 4)
  for (const name of names) {
    const found = items.get(name)
    if (!found) continue
    style(found)
    const sites = (found.files ?? [])
      .filter((file: any) => /\.[jt]sx?$/.test(file.path ?? "") && file.content)
      .flatMap((file: any) => {
        try {
          return collectSites(file.content)
        } catch {
          return []
        }
      })
    const rows = sites.map((site: any) => {
      const words = site.value.split(/\s+/).filter(Boolean)
      const kept = words.filter((word: string) => !LOADS.test(word))
      dropped += words.length - kept.length
      return [site.scope, site.slot, kept.join(" "), ...(site.maybe ? [1] : [])]
    })
    if (rows.length && !source.skip?.includes(name)) components[name] = rows
  }
  // A variable of theirs may stand on one that they give to Tailwind only, which writes no such variable.
  const needed = () => [...JSON.stringify([sheet.light, sheet.dark, sheet.css]).matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]!)
  for (let more = true; more; ) {
    more = false
    for (const name of needed()) {
      if (name in sheet.light || !(name in sheet.theme) || sheet.theme[name]!.includes(`var(--${name}`)) continue
      sheet.light[name] = sheet.theme[name]!
      more = true
    }
  }
  if (!("destructive-foreground" in sheet.light) && JSON.stringify(components).includes("text-destructive-foreground")) {
    sheet.light["destructive-foreground"] = "oklch(0.985 0 0)"
    sheet.theme["color-destructive-foreground"] ??= "var(--destructive-foreground)"
  }
  // Fonts given through other variables, some of which only their own site sets: written out.
  const all: Vars = { ...sheet.theme, ...sheet.light }
  const written = (value: string, seen: string[] = []): string =>
    value
      .split(/,\s*(?![^(]*\))/)
      .flatMap((part) => {
        const name = /^var\(--([\w-]+)/.exec(part)?.[1]
        if (!name) return [part.replace(/ Variable(?=["']?$)/, "")]
        return name in all && !seen.includes(name) ? [written(all[name]!, [...seen, name])].filter(Boolean) : []
      })
      .join(", ")
  for (const vars of [sheet.theme, sheet.light]) {
    for (const [name, value] of Object.entries(vars)) {
      if (/^font-(?!weight|size)/.test(name) && /["']|var\(/.test(value)) vars[name] = written(value, [name]) || value
    }
  }
  const fonts = [...new Set([...(await fontsOf(sheet.theme)), ...(await fontsOf(sheet.light))])]
  const { name, title, site, repo } = source
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ name, title, site, repo, license: "MIT", fonts, ...sheet, components }) + "\n")
  licences.push(`## ${title}\n\nhttps://github.com/${repo}: classes, variables and CSS, in \`${name}.json\` and \`../components.json\`.\n\n\`\`\`\n${licence.trim()}\n\`\`\`\n`)
  console.log(name, Object.keys(components).length, "components,", Object.keys(sheet.light).length, "variables,", sheet.css.length, "letters of CSS,", fonts.join("+") || "no fonts", dropped ? `, ${dropped} classes left out` : "")
}, 6)

// --- themes of tweakcn ---------------------------------------------------------

/** The value of a literal, without running anything. */
function literal(node: ObjectExpression["properties"][number] | ObjectExpression | any): any {
  if (node.type === "StringLiteral" || node.type === "NumericLiteral") return node.value
  if (node.type !== "ObjectExpression") return undefined
  return Object.fromEntries(node.properties.filter((one: any) => one.type === "ObjectProperty").map((one: any) => [one.key.name ?? one.key.value, literal(one.value)]))
}
const list = fs.readFileSync(path.join(tweakcn, "utils/theme-presets.ts"), "utf8")
const presets = literal(parseExpression(list.slice(list.indexOf("{", list.indexOf("defaultPresets")), list.lastIndexOf("}") + 1)))
const themes = []
for (const [name, preset] of Object.entries(presets as Record<string, { label: string; styles: { light: Vars; dark: Vars } }>)) {
  const clean = (vars: Vars) => Object.fromEntries(Object.entries(vars ?? {}).filter(([key, value]) => /^[\w-]+$/.test(key) && typeof value === "string" && !/[;{}]|url\(/.test(value)))
  const light = clean(preset.styles.light)
  themes.push({ name: `tweakcn-${name}`, title: preset.label, light, dark: clean(preset.styles.dark), fonts: await fontsOf({ "font-sans": light["font-sans"] ?? "" }) })
}
fs.writeFileSync(path.join(out, "themes.json"), JSON.stringify(themes) + "\n")
licences.sort()
licences.push(`## tweakcn\n\nhttps://github.com/jnsahaj/tweakcn: the themes in \`themes.json\`. Changed: only their form, from TypeScript to JSON.\n\n\`\`\`\n${fs.readFileSync(path.join(tweakcn, "LICENSE"), "utf8").trim()}\n\`\`\`\n`)
fs.writeFileSync(path.join(out, "LICENSES.md"), `# Licences of the looks and themes in this folder\n\nMade by others and taken over with thanks. From the components only the classes were taken, no code.\n\n${licences.join("\n")}`)
console.log(themes.length, "themes of tweakcn")
