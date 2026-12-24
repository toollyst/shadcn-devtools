import assert from "node:assert/strict"
import { test } from "node:test"
import { beyondCode, edits, fromCode, others, OWN, previewOf, show, takeOther, themeVars, toCode, toCss, type Look, type Own } from "../src/client/look.ts"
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

test("a look by others brings its colours, which a chosen theme goes over", () => {
  const look = { ...OWN, style: "brut-ui" }
  const theirs = others.looks.find((one) => one.name === "brut-ui")!
  assert.equal(show(look, app).light.primary, theirs.light.primary)
  assert.notEqual(show({ ...look, theme: "blue" }, app).light.primary, theirs.light.primary)
  assert.equal(previewOf(look).style, "brut-ui")
})

test("a theme by others brings its fonts, radius and shadows, unless they are chosen", () => {
  const theme = others.themes.find((one) => one.name === "tweakcn-cyberpunk")!
  const look = { ...OWN, theme: theme.name }
  const shown = show(look, app)
  assert.equal(shown.light.background, theme.light.background)
  assert.equal(shown.light.radius, theme.light.radius)
  assert.equal(shown.sans, theme.light["font-sans"])
  assert.match(shown.light["shadow-md"]!, /color-mix/)
  assert.equal(previewOf(look).shadows, true)
  assert.equal(show({ ...look, radius: "large" }, app).light.radius, "0.875rem")
  assert.match(show({ ...look, font: "lora" }, app).sans!, /Lora/)
})

test("a theme leaves the red words of a look that writes on light red", () => {
  const theirs = others.looks.find((one) => one.name === "sortui")!
  for (const mode of ["light", "dark"] as const) {
    const shown = show({ ...OWN, style: "sortui", theme: "tweakcn-catppuccin" }, app)
    assert.equal(shown[mode]["destructive-foreground"], theirs[mode]["destructive-foreground"])
  }
})

test("a code of create leaves out what create does not have, and it is named", () => {
  const theme = others.themes[0]!
  const look = { ...OWN, style: "brut-ui", theme: theme.name }
  assert.equal(toCode(look, own), toCode(OWN, own))
  assert.deepEqual(beyondCode(look), ["Brut UI", theme.title])
})

test("every look and theme by others can be written: plain values only", () => {
  for (const { name } of others.looks) assertPlain({ ...OWN, style: name })
  for (const { name } of others.themes) assertPlain({ ...OWN, theme: name })
})
function assertPlain(look: Look) {
  const shown = show(look, app)
  for (const [name, value] of Object.entries({ ...shown.light, ...shown.dark, ...themeVars(look, shown) })) {
    assert.match(name, /^[\w-]+$/)
    assert.doesNotMatch(value, /[;{}]|\/\*|url\((?!["']?data:)/, `${look.style ?? look.theme} ${name}`)
  }
}

test("a look by others gives way to nothing of create's, keeps your edits, and goes off when pressed again", () => {
  const mine = { ...OWN.tokens, light: { primary: "red" }, font: "lora" }
  const before: Look = { ...OWN, style: "luma", theme: "rose", font: "inter", radius: "large", iconLibrary: "tabler", tokens: mine }
  const brut = takeOther(before, "style", "brut-ui")
  assert.deepEqual(brut, { ...OWN, style: "brut-ui", iconLibrary: "tabler", tokens: mine })
  const themed = takeOther(brut, "theme", "tweakcn-cyberpunk")
  assert.equal(themed.style, "brut-ui")
  assert.equal(takeOther(themed, "theme", "tweakcn-cyberpunk").theme, null)
  assert.equal(edits(mine), 2)
})

test("a font chosen by hand goes over that of the look, and into the code", () => {
  const look: Look = { ...OWN, font: "inter", tokens: { ...OWN.tokens, font: "lora" } }
  assert.match(show(look, app).sans!, /Lora/)
  assert.equal(fromCode(toCode(look, own))!.font, "lora")
  assert.deepEqual(beyondCode(look), [])
})
