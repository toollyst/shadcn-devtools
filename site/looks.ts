/**
 * What the dev server does in an app, done ahead for a page without one: every class string of the
 * components is written down in each look, and the one to show is picked in the browser.
 * For this page only. In an app nothing of the panel gets into what is built.
 */
import fs from "node:fs"
import path from "node:path"
import { parse } from "@babel/parser"
import type { CallExpression, Expression, Node, Statement } from "@babel/types"
import MagicString from "magic-string"
import type { Plugin } from "vite"
import { wrapIcons } from "../src/core/icons.ts"
import type { Others } from "../src/core/others.ts"
import { detect, MENU_COLORS, restyle, type StyleData } from "../src/core/restyle.ts"
import { collectSites } from "../src/core/sites.ts"
import type { FileState } from "../src/protocol.ts"
import { SHADOWS_TO_TUNE, stylesOf } from "../src/server/devtools.ts"

const site = import.meta.dirname
const read = (file: string) => fs.readFileSync(path.join(site, "..", file), "utf8")
const data: StyleData = JSON.parse(read("data/components.json"))
const others: Others = JSON.parse(read("data/others.json"))
const icons = JSON.parse(read("data/icons/names.json"))

const UI = path.join(site, "src/components/ui")
const RUNTIME = path.join(site, "src/devtools/look.ts")
const SHEET = path.join(site, "src/index.css")
const sheetOf = (look: string) => path.join(site, `src/look.${look}.css`)
const LOOKS = "virtual:looks"

/** Where the component's own strings stand in the source, and each of them in every look, unlike ones once. */
function stringsOf(code: string, name: string) {
  const own = detect(code, name, data, "default", "vega")
  const sites = collectSites(code)
  const table = sites.map(() => [] as string[])
  for (const menuColor of MENU_COLORS) {
    for (const style of data.styles) {
      const done = own.score >= 0.5 && restyle(code, name, { ...own, menuColor: "default" }, { style, menuColor }, data)
      const now = done ? collectSites(done.code) : sites
      if (now.length !== sites.length) throw new Error(`${name} in ${style}: other strings than before`)
      now.forEach((site, at) => table[at]!.push(site.value))
    }
  }
  return sites.flatMap((site, at) => {
    let all = table[at]!
    if (all.every((value) => value === site.value)) return []
    // Most strings are the same whatever the menus are like.
    const count = data.styles.length
    if (all.every((value, look) => value === all[look % count])) all = all.slice(0, count)
    const values = [...new Set(all)]
    const map = all.map((value) => String.fromCharCode(48 + values.indexOf(value))).join("")
    return [{ ...site, call: `__look(${JSON.stringify(values)}, ${JSON.stringify(map)})` }]
  })
}

type Fn = { start: number; body: Node; arrow: boolean }
/** The function of a component, also within `memo()` or `forwardRef()`. */
function functionIn(node: Expression | null | undefined): Fn | undefined {
  if (node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression") return { start: node.start!, body: node.body, arrow: node.body.type !== "BlockStatement" }
  if (node?.type === "CallExpression") return functionIn(node.arguments[0] as Expression)
}
const isCva = (node: Expression | null | undefined): node is CallExpression => node?.type === "CallExpression" && node.callee.type === "Identifier" && node.callee.name === "cva"

function live(code: string, name: string) {
  const strings = stringsOf(code, name)
  if (!strings.length && !/Variants\(/.test(code)) return
  const out = new MagicString(code)
  for (const { start, end, kind, call } of strings) out.overwrite(start, end, kind === "attribute" ? `{${call}}` : call)

  const { program } = parse(code, { sourceType: "module", plugins: ["typescript", "jsx"] })
  const covered: Node[] = []
  const follow = (fn: Fn | undefined) => {
    if (!fn) return
    const { body, arrow } = fn
    covered.push(body)
    const text = code.slice(body.start!, body.end!)
    if (!/Variants\(/.test(text) && !strings.some(({ start }) => start >= body.start! && start < body.end!)) return
    if (arrow) {
      out.appendRight(body.start!, "(__useLook(), ")
      out.appendLeft(body.end!, ")")
    } else out.appendLeft(body.start! + 1, " __useLook();")
  }
  for (const statement of program.body) {
    const node = (statement.type === "ExportNamedDeclaration" ? statement.declaration : statement) as Statement | null
    if (node?.type === "FunctionDeclaration") /^[A-Z]/.test(node.id!.name) ? follow({ start: node.start!, body: node.body, arrow: false }) : covered.push(node.body)
    if (node?.type !== "VariableDeclaration") continue
    for (const { id, init } of node.declarations) {
      if (isCva(init)) {
        // Made anew in each look, since it holds its strings from the start.
        out.appendRight(init.start!, "__live(() => ")
        out.appendLeft(init.end!, ")")
        covered.push(init)
      } else if (id.type === "Identifier" && /^[A-Z]/.test(id.name)) follow(functionIn(init))
      else if (init) functionIn(init) && covered.push(init)
    }
  }
  const lost = strings.find(({ start }) => !covered.some((node) => start >= node.start! && start < node.end!))
  if (lost) throw new Error(`${name}: "${lost.value.slice(0, 60)}" is read once only, so it would not change`)
  out.prepend(`import { look as __look, live as __live, useLook as __useLook } from ${JSON.stringify(RUNTIME)};`)
  return out.toString()
}

export function looks(): Plugin[] {
  const made = new Map<string, { code: string; result: string | undefined }>()
  return [
    {
      name: "site:looks",
      enforce: "pre",
      resolveId(id, importer) {
        if (id === LOOKS) return `\0${LOOKS}`
        const [file = "", query] = id.split("?")
        const look = file.match(/look\.([\w-]+)\.css$/)?.[1]
        if (look) return sheetOf(look) + (query ? `?${query}` : "")
        // The panel talks to the page itself, in the place of a dev server.
        if (id === "./link.ts" && importer?.includes("/src/client/")) return path.join(site, "src/devtools/link.ts")
      },
      load(id) {
        const look = id.match(/\/look\.([\w-]+)\.css(?!\?url)/)?.[1]
        if (look) {
          const other = others.looks.find(({ name }) => name === look)
          return fs.readFileSync(SHEET, "utf8") + SHADOWS_TO_TUNE + stylesOf(data, other)
        }
        if (id !== `\0${LOOKS}`) return
        const files = fs.readdirSync(UI).map((file): FileState => ({ name: file.replace(".tsx", ""), file: `components/ui/${file}`, installed: "radix-vega", switched: 1, edited: 0, missing: 0 }))
        const sheets = others.looks.map(({ name }) => `${JSON.stringify(name)}: () => import("${sheetOf(name)}?url")`)
        return `export const styles = ${JSON.stringify(data.styles)}
          export const menus = ${JSON.stringify(MENU_COLORS)}
          export const files = ${JSON.stringify(files)}
          export const sheets = { ${sheets.join(", ")} }`
      },
      transform: {
        order: "pre",
        handler(code, id) {
          const [file = ""] = id.split("?")
          if (file === SHEET) return { code: code + SHADOWS_TO_TUNE + stylesOf(data), map: null }
          if (path.dirname(file) !== UI) return
          let known = made.get(file)
          if (known?.code !== code) made.set(file, (known = { code, result: live(code, path.basename(file, ".tsx")) }))
          return known.result && { code: known.result, map: null }
        },
      },
    },
    {
      name: "site:icons",
      enforce: "pre",
      transform: {
        order: "pre",
        handler(code, id) {
          const [file = "", query] = id.split("?")
          if (query || !file.startsWith(path.join(site, "src")) || !file.endsWith(".tsx")) return
          return wrapIcons(code, file, icons, path.join(site, "../src/runtime/icon.ts"))
        },
      },
    },
  ]
}
