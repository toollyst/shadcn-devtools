/** Small, careful edits of a stylesheet's own variables. Everything else stays as it is. */

export type Vars = Record<string, string>
/** For each block, the values to put in; null takes a variable out. */
export type CssEdit = Record<string, Record<string, string | null>>

type Block = { start: number; end: number }

/** The inside of each top-level block with this selector, comments and strings passed over. */
function blocks(css: string, selector: string): Block[] {
  const found: Block[] = []
  let depth = 0
  let head = 0
  let inside: number | undefined
  for (let at = 0; at < css.length; at++) {
    const letter = css[at]!
    if (letter === "/" && css[at + 1] === "*") {
      const close = css.indexOf("*/", at + 2)
      const end = close < 0 ? css.length : close + 1
      if (depth === 0 && !css.slice(head, at).trim()) head = end + 1
      at = end
    } else if (letter === '"' || letter === "'") {
      for (at++; at < css.length && css[at] !== letter; at++) if (css[at] === "\\") at++
    } else if (letter === ";" && depth === 0) head = at + 1
    else if (letter === "{") {
      if (depth++ === 0 && css.slice(head, at).trim().replace(/\s+/g, " ") === selector) inside = at + 1
    } else if (letter === "}" && --depth === 0) {
      if (inside !== undefined) found.push({ start: inside, end: at })
      inside = undefined
      head = at + 1
    }
  }
  return found
}

const declaration = (name: string) => new RegExp(`(^|[;{\\s])(--${name}\\s*:\\s*)([^;}]*?)(\\s*)(;|$)`)

export function readVar(css: string, selector: string, name: string) {
  for (const { start, end } of blocks(css, selector)) {
    const value = css.slice(start, end).match(declaration(name))?.[3]
    if (value !== undefined) return value
  }
}

export function editCss(css: string, edit: CssEdit) {
  for (const [selector, vars] of Object.entries(edit)) {
    for (const [name, value] of Object.entries(vars)) {
      const all = blocks(css, selector)
      const own = all.find(({ start, end }) => declaration(name).test(css.slice(start, end)))
      if (own) {
        const body = css.slice(own.start, own.end)
        const next =
          value === null
            ? body.replace(new RegExp(`\\n?[ \\t]*--${name}\\s*:[^;}]*;?`), "")
            : body.replace(declaration(name), (_, before, head, __, space, close) => before + head + value + space + close)
        css = css.slice(0, own.start) + next + css.slice(own.end)
      } else if (value !== null) {
        const last = all.at(-1)
        if (!last) {
          css = `${css.trimEnd()}\n\n${selector} {\n  --${name}: ${value};\n}\n`
          continue
        }
        const body = css.slice(last.start, last.end)
        const indent = body.match(/\n([ \t]+)--/)?.[1] ?? "  "
        css = `${css.slice(0, last.start)}${body.trimEnd()}\n${indent}--${name}: ${value};\n${css.slice(last.end)}`
      }
    }
  }
  return css
}
