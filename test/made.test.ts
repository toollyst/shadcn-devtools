import assert from "node:assert/strict"
import { test } from "node:test"
import { beyondCode, edits, OWN, show, themeOf, toCode, type Look, type Own } from "../src/client/look.ts"
import { alike, greysFrom, hex, isMade, name, parse, themeFrom } from "../src/client/made.ts"
import type { AppConfig } from "../src/protocol.ts"

const app: AppConfig = { style: "base-vega", baseColor: "zinc", iconLibrary: "lucide", menuColor: "default", menuAccent: "subtle" }
const own: Own = { ...OWN, style: "vega", baseColor: "zinc", theme: "zinc" }
const ORANGE = "oklch(0.6958 0.2043 43.49)"

test("a color of one's own stays the very color", () => {
  assert.equal(hex(parse(ORANGE)), "#ff6600")
  assert.equal(show({ ...OWN, theme: ORANGE }, app).light.primary, ORANGE)
})

test("only a plain color is one's own, not a name or anything else", () => {
  assert.ok(isMade(ORANGE))
  for (const other of [null, "blue", "tweakcn-catppuccin", "oklch(1 0 0);}", "red"]) assert.ok(!isMade(other))
})

test("words on it can be read, on light ground and on dark", () => {
  const white = "oklch(0.985 0 0)"
  assert.equal(themeFrom(parse("oklch(0.488 0.243 264.38)")).light["primary-foreground"], white)
  assert.notEqual(themeFrom(parse("oklch(0.9 0.15 100)")).light["primary-foreground"], white)
  // A black button would be lost on a dark page.
  assert.ok(parse(themeFrom(parse("oklch(0.2 0 0)")).dark.primary!).l > 0.8)
})

test("a theme of one's own sets what one of create sets, but the greys", () => {
  const theirs = Object.keys(themeOf("blue")!.light).filter((key) => !key.startsWith("secondary"))
  assert.deepEqual(Object.keys(themeFrom(parse(ORANGE)).light).sort(), theirs.sort())
})

test("tinted greys keep how light each is, and come close to those of create", () => {
  const neutral = themeOf("neutral")!
  const greys = greysFrom({ l: 0.5, c: 0.021, h: 214, a: 1 }, neutral)
  const mist = themeOf("mist")!
  for (const mode of ["light", "dark"] as const) {
    for (const key of ["muted-foreground", "border", "muted", "foreground", "card"]) {
      if (!isMade(greys[mode][key]) || !isMade(mist[mode][key])) continue
      const [mine, plain, theirs] = [greys, neutral, mist].map((theme) => parse(theme[mode][key]!)) as [ReturnType<typeof parse>, ReturnType<typeof parse>, ReturnType<typeof parse>]
      assert.equal(mine.l, plain.l)
      assert.ok(Math.abs(mine.c - theirs.c) < 0.004, `${mode} ${key}: ${name(mine)} beside ${name(theirs)}`)
    }
  }
})

test("a code of create leaves them out and says so", () => {
  const look: Look = { ...OWN, baseColor: ORANGE, theme: ORANGE, chartColor: ORANGE }
  assert.equal(edits(look), 3)
  assert.equal(toCode(look, own), toCode(OWN, own))
  assert.deepEqual(beyondCode(look), ["colors of your own"])
})

test("one color written in two ways is the same color", () => {
  const red = { l: 0.577, c: 0.245, h: 27.3, a: 1 }
  assert.ok(alike(red, { l: 0.5771, c: 0.2448, h: 27.4, a: 1 }))
  assert.ok(alike({ ...red, h: 359.5 }, { ...red, h: 0.5 }))
  // A grey has no hue to speak of.
  assert.ok(alike({ l: 0.205, c: 0, h: 0, a: 1 }, { l: 0.205, c: 0.0001, h: 264, a: 1 }))
  assert.ok(!alike(red, { ...red, h: 40 }))
  assert.ok(!alike(red, { ...red, l: 0.6 }))
  assert.ok(!alike(red, { ...red, a: 0.5 }))
  assert.ok(!alike(red, null))
})
