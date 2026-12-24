import assert from "node:assert/strict"
import { test } from "node:test"
import { fromCode, OWN, show, toCode, toCss, type Look, type Own } from "../src/client/look.ts"
import type { AppConfig } from "../src/protocol.ts"
import { generateRandomConfig } from "../src/vendor/preset.ts"

const app: AppConfig = { style: "base-vega", baseColor: "neutral", iconLibrary: "lucide", menuColor: "default", menuAccent: "subtle" }
const own: Own = { style: "vega", baseColor: "neutral", theme: "neutral", chartColor: null, font: "inter", fontHeading: "inherit", iconLibrary: "lucide", radius: "default", menuColor: "default", menuAccent: "subtle" }

test("a code of create gives the same code back", () => {
  for (let n = 0; n < 300; n++) {
    const code = toCode({ ...OWN, ...generateRandomConfig() } as Look, own)
    assert.equal(toCode(fromCode(code)!, own), code)
  }
  assert.equal(toCode(fromCode("b2D0xPobR")!, own), "b2D0xPobR")
})

test("reads a code from an address or a command, and nothing else", () => {
  const code = toCode({ ...OWN, style: "luma", theme: "rose" }, own)
  for (const text of [code, ` ${code} `, `https://ui.shadcn.com/create?preset=${code}`, `npx shadcn@latest apply --preset ${code}`]) {
    assert.equal(fromCode(text)?.style, "luma", text)
    assert.equal(fromCode(text)?.theme, "rose", text)
  }
  for (const text of ["", "hello world", "https://example.com"]) assert.equal(fromCode(text), null, text)
})

test("Lyra and Sera have no radius, unless it is set by hand", () => {
  assert.equal(show({ ...OWN, style: "sera", radius: "large" }, app).light.radius, "0")
  assert.equal(show({ ...OWN, style: "sera", tokens: { ...OWN.tokens, radius: 1 } }, app).light.radius, "1rem")
})

test("nothing chosen writes nothing; what is chosen can be copied as CSS", () => {
  assert.equal(toCss(OWN, app), "")
  const css = toCss({ ...OWN, theme: "blue", font: "lora", tokens: { ...OWN.tokens, dark: { ring: "red" }, tracking: 0.01 } }, app)
  assert.match(css, /^@import url\("https:\/\/fonts\.googleapis\.com/)
  assert.match(css, /:root \{\n  --primary: oklch/)
  assert.match(css, /\.dark \{[^}]*--ring: red;/)
  assert.match(css, /letter-spacing: 0\.01em/)
})
