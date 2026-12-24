import { parse } from "@babel/parser"
import MagicString from "magic-string"
import { PATH } from "../protocol.ts"

/** Puts the panel's script into the `<body>` of a root layout, for frameworks without an index.html. */
export function addPanel(_: string, code: string) {
  if (!/<body[\s>]/.test(code) || !/<(html|Html)[\s>]/.test(code)) return
  const { tokens } = parse(code, { sourceType: "module", errorRecovery: true, plugins: ["typescript", "jsx"], tokens: true })
  const at = tokens!.findIndex((token, index) => token.value === "body" && tokens![index - 1]?.type.label === "jsxTagStart")
  const end = tokens!.slice(at).find((token) => token.type.label === "jsxTagEnd")
  if (at < 0 || !end) return
  const out = new MagicString(code)
  out.appendLeft(end.end, `<script async type="module" src="${PATH}/client.js" />`)
  return { code: out.toString(), map: out.generateMap({ hires: "boundary" }) }
}
