/**
 * Themes made of one color of one's own, in the way of those of create: the main color with its
 * text and five for charts, or greys with a tint of it. No DOM here, so that it can be tested.
 */
import type { Vars } from "../core/css.ts"

export type Oklch = { l: number; c: number; h: number; a: number }
const OWN = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/

/** Whether a base color, theme or chart color is one's own: then its name is the color. */
export const isMade = (name: string | null | undefined): name is string => OWN.test(name ?? "")
export function parse(name: string): Oklch {
  const [, l, c, h] = OWN.exec(name)!
  return { l: Number(l), c: Number(c), h: Number(h), a: 1 }
}
const tidy = (value: number, digits: number) => Number(value.toFixed(digits))
export const name = ({ l, c, h }: Pick<Oklch, "l" | "c" | "h">) => `oklch(${tidy(l, 4)} ${tidy(c, 4)} ${tidy(h, 2)})`

const within = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))

/** Red, green and blue as light, cut to what a screen shows. */
function light({ l, c, h }: Oklch) {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((part) => within(0, part, 1)) as [number, number, number]
}
export function hex(color: Oklch) {
  const parts = light(color).map((part) => (part <= 0.0031308 ? part * 12.92 : 1.055 * part ** (1 / 2.4) - 0.055))
  if (color.a < 1) parts.push(color.a)
  return `#${parts.map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("")}`
}
const brightness = (color: Oklch) => light(color).reduce((sum, part, at) => sum + part * [0.2126, 0.7152, 0.0722][at]!, 0)

/** White words, as nearly every theme has them, for as long as they can be read. */
const wordsOn = (color: Oklch) => (1.05 / (brightness(color) + 0.05) >= 3 ? "oklch(0.985 0 0)" : "oklch(0.205 0 0)")

/** The color itself; on dark ground lighter where it would be lost there. */
const onDark = (color: Oklch): Oklch =>
  color.c < 0.04 ? { ...color, l: color.l < 0.5 ? within(0.8, 1.127 - color.l, 0.985) : color.l } : { ...color, l: Math.max(color.l, 0.45) }

function charts({ l, c, h }: Oklch): Vars {
  const middle = within(0.5, l, 0.62)
  const steps: Array<[lighter: number, strength: number]> = [[0.25, 0.45], [0.08, 0.9], [0, 1], [-0.06, 1], [-0.12, 0.85]]
  return Object.fromEntries(steps.map(([lighter, strength], at) => [`chart-${at + 1}`, name({ l: middle + lighter, c: c * strength, h })]))
}

export function themeFrom(color: Oklch): { light: Vars; dark: Vars } {
  const of = (main: Oklch): Vars => ({
    primary: name(main), "primary-foreground": wordsOn(main), ...charts(color),
    "sidebar-primary": name(main), "sidebar-primary-foreground": wordsOn(main),
  })
  return { light: of(color), dark: of(onDark(color)) }
}

/** The most tint that greys take: more, and they are colors. */
export const TINT = 0.05
// How much of it each lightness has, measured from the tinted greys of create.
const SHARES: Array<[l: number, share: number]> = [[0, 0], [0.148, 0.2], [0.218, 0.38], [0.275, 0.52], [0.378, 0.71], [0.45, 0.81], [0.56, 1], [0.723, 0.67], [0.872, 0.33], [0.925, 0.24], [0.963, 0.1], [0.987, 0.1], [1, 0]]
function share(l: number) {
  const next = SHARES.findIndex(([at]) => at >= l)
  if (next <= 0) return 0
  const [low, high] = [SHARES[next - 1]!, SHARES[next]!]
  return low[1] + ((l - low[0]) / (high[0] - low[0])) * (high[1] - low[1])
}
/** The neutral greys with a tint. */
export function greysFrom({ c, h }: Oklch, neutral: { light: Vars; dark: Vars }): { light: Vars; dark: Vars } {
  const most = Math.min(c, TINT)
  const tinted = (vars: Vars): Vars =>
    Object.fromEntries(Object.entries(vars).map(([key, value]) => [key, value.replace(/^oklch\(([\d.]+) 0 0\)$/, (_, l: string) => name({ l: Number(l), c: most * share(Number(l)), h }))]))
  return { light: tinted(neutral.light), dark: tinted(neutral.dark) }
}

/** Whether two are one colour, though written in different ways: some bundlers turn `oklch()` into `lab()`. */
export function alike(a: Oklch | null, b: Oklch | null) {
  if (!a || !b) return false
  const turn = Math.abs(a.h - b.h) % 360
  const grey = Math.max(a.c, b.c) < 0.005
  return Math.abs(a.l - b.l) < 0.005 && Math.abs(a.c - b.c) < 0.005 && Math.abs(a.a - b.a) < 0.01 && (grey || Math.min(turn, 360 - turn) < 3)
}
