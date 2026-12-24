import { parse } from "@babel/parser"
import MagicString from "magic-string"

/** For each library, Lucide's name for each of its icons. */
export type IconNames = Record<string, Record<string, string>>

const PACKAGES: Record<string, string> = {
  "lucide-react": "lucide",
  "@tabler/icons-react": "tabler",
  "@phosphor-icons/react": "phosphor",
  "@phosphor-icons/react/ssr": "phosphor",
  "@hugeicons/core-free-icons": "hugeicons",
  "@hugeicons/react": "",
  "@remixicon/react": "remixicon",
}
const USED = new RegExp(`from\\s*["'](${Object.keys(PACKAGES).join("|")})["']`)

/** Puts our wrapper around the icons a file imports, so that another library can be shown. */
export function wrapIcons(code: string, file: string, names: IconNames, runtime: string) {
  if (!USED.test(code)) return
  const { program } = parse(code, {
    sourceType: "module",
    errorRecovery: true,
    plugins: /\.[jt]sx$|\.js$/.test(file) ? (/\.ts/.test(file) ? ["typescript", "jsx"] : ["jsx"]) : ["typescript"],
  })
  const out = new MagicString(code)
  const helpers = new Set<string>()
  let first: number | undefined
  for (const node of program.body) {
    if (node.type !== "ImportDeclaration" || node.importKind === "type") continue
    const library = PACKAGES[node.source.value]
    if (library === undefined) continue
    const lines: string[] = []
    for (const part of node.specifiers) {
      if (part.type !== "ImportSpecifier" || part.importKind === "type") continue
      const imported = part.imported.type === "Identifier" ? part.imported.name : part.imported.value
      const local = part.local.name
      const known = names[library]
      let call: string
      if (!library) {
        if (imported !== "HugeiconsIcon") continue
        call = `__sdt_hugeicon(__sdt_${local})`
        helpers.add("hugeicon")
      } else {
        // Types and anything else that is no icon we know are left alone.
        if (!known || !Object.hasOwn(known, imported)) continue
        const helper = library === "hugeicons" ? "drawing" : "icon"
        const name = JSON.stringify(known[imported])
        call = library === "hugeicons" ? `__sdt_drawing(${name}, __sdt_${local})` : `__sdt_icon("${library}", ${name}, __sdt_${local})`
        helpers.add(helper)
      }
      out.overwrite(part.start!, part.end!, `${imported} as __sdt_${local}`)
      lines.push(`const ${local} = ${call};`)
    }
    if (!lines.length) continue
    first ??= node.end!
    out.appendLeft(node.end!, `;${lines.join("")}`)
  }
  if (first === undefined) return
  const imports = [...helpers].map((name) => `${name} as __sdt_${name}`).join(", ")
  out.appendRight(first, `import { ${imports} } from ${JSON.stringify(runtime)};`)
  return { code: out.toString(), map: out.generateMap({ hires: "boundary", source: file }) }
}
