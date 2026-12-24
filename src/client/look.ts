/** From what was chosen to the variables that show it. No DOM here, so that it can be tested. */
import looks from "../../data/looks.json" with { type: "json" }
import type { Vars } from "../core/css.ts"
import type { MenuColor } from "../core/restyle.ts"
import type { AppConfig, Preview } from "../protocol.ts"
import { decodePreset, encodePreset } from "../vendor/preset.ts"

export type Shadow = { strength: number; distance: number; blur: number; color: string }
export type Tokens = {
  light: Vars
  dark: Vars
  radius: number | null
  spacing: number | null
  tracking: number | null
  shadow: Shadow | null
}
/** Each choice as in ui.shadcn.com/create; null leaves the app's own. */
export type Look = {
  style: string | null
  baseColor: string | null
  theme: string | null
  chartColor: string | null
  font: string | null
  fontHeading: string | null
  iconLibrary: string | null
  radius: string | null
  menuColor: string | null
  menuAccent: string | null
  tokens: Tokens
}
export type Choice = Exclude<keyof Look, "tokens">

export const NO_TOKENS: Tokens = { light: {}, dark: {}, radius: null, spacing: null, tracking: null, shadow: null }
export const OWN: Look = {
  style: null, baseColor: null, theme: null, chartColor: null, font: null, fontHeading: null,
  iconLibrary: null, radius: null, menuColor: null, menuAccent: null, tokens: NO_TOKENS,
}

export const BASE_COLORS = ["neutral", "stone", "zinc", "mauve", "olive", "mist", "taupe"]
export const RADII = [
  { name: "none", title: "None", value: "0" },
  { name: "small", title: "Small", value: "0.45rem" },
  { name: "medium", title: "Medium", value: "0.625rem" },
  { name: "large", title: "Large", value: "0.875rem" },
]
export const ICONS = ["lucide", "tabler", "hugeicons", "phosphor", "remixicon"]
export const MENUS = [
  { name: "default", title: "Solid" },
  { name: "default-translucent", title: "Translucent" },
  { name: "inverted", title: "Inverted" },
  { name: "inverted-translucent", title: "Inverted translucent" },
]

export const fonts = looks.fonts
export const styles = looks.styles
type Theme = { name: string; title: string; light: Vars; dark: Vars }
export const themes = looks.themes as unknown as Theme[]
export const themeOf = (name: string | null) => themes.find((theme) => theme.name === name)
const fontOf = (name: string | null) => fonts.find((font) => font.name === name)
const COLOURED = Object.keys(themeOf("blue")!.light)

/** As create does: Lyra and Sera have no radius, Rhea has no large one. */
export function radiusOf({ style, radius }: Look) {
  if (style === "lyra" || style === "sera") return "none"
  if (style === "rhea" && radius === "large") return "medium"
  return radius
}

/** Create's "default" is as round as "medium", though it has a code of its own. */
export const shownRadius = (look: Look) => (radiusOf(look) === "default" ? "medium" : radiusOf(look))

const only = (vars: Vars, test: (name: string) => boolean) =>
  Object.fromEntries(Object.entries(vars).filter(([name]) => name !== "radius" && test(name)))

/** The colours of one mode, as shadcn's buildRegistryTheme puts them together. */
function colours(look: Look, mode: "light" | "dark", app: AppConfig): Vars {
  const vars: Vars = {}
  const base = themeOf(look.baseColor)
  const theme = themeOf(look.theme)
  // Without a theme chosen, the app keeps its own main colour and charts.
  if (base) Object.assign(vars, only(base[mode], (name) => Boolean(theme) || !COLOURED.includes(name)))
  if (theme) Object.assign(vars, only(theme[mode], () => true))
  const chart = themeOf(look.chartColor)
  if (chart) Object.assign(vars, only(chart[mode], (name) => name.startsWith("chart-")))
  if (look.menuAccent === "bold") {
    vars.accent = "var(--primary)"
    vars["accent-foreground"] = "var(--primary-foreground)"
  } else if (look.menuAccent === "subtle" && app.menuAccent === "bold") {
    const plain = (base ?? themeOf(app.baseColor) ?? themeOf("neutral")!)[mode]
    vars.accent = plain.accent!
    vars["accent-foreground"] = plain["accent-foreground"]!
  }
  return { ...vars, ...look.tokens[mode] }
}

// Tailwind's own shadows, layer by layer: [y, blur, spread, opacity].
const SHADOWS: Record<string, number[][]> = {
  "2xs": [[1, 0, 0, 0.05]],
  xs: [[1, 2, 0, 0.05]],
  sm: [[1, 3, 0, 0.1], [1, 2, -1, 0.1]],
  md: [[4, 6, -1, 0.1], [2, 4, -2, 0.1]],
  lg: [[10, 15, -3, 0.1], [4, 6, -4, 0.1]],
  xl: [[20, 25, -5, 0.1], [8, 10, -6, 0.1]],
  "2xl": [[25, 50, -12, 0.25]],
}
const round = (value: number) => Math.round(value * 100) / 100

export function shadowVars({ strength, distance, blur, color }: Shadow): Vars {
  return Object.fromEntries(
    Object.entries(SHADOWS).map(([size, layers]) => [
      `shadow-${size}`,
      layers
        .map(([y, b, s, o]) => `0 ${round(y! * distance)}px ${round(b! * blur)}px ${s}px ${color.replace(")", ` / ${round(Math.min(o! * strength, 1))})`)}`)
        .join(", "),
    ])
  )
}

export type Shown = {
  light: Vars
  dark: Vars
  /** The font of the text and of headings, as families. */
  sans: string | null
  heading: string | null
  /** Names on Google Fonts. */
  load: string[]
  tracking: string | null
}

const GENERIC: Record<string, string> = { serif: "serif", mono: "monospace", sans: "sans-serif" }
const family = (font: { title: string; type: string } | undefined) => (font ? `"${font.title}", ${GENERIC[font.type]}` : null)

export function show(look: Look, app: AppConfig): Shown {
  const { tokens } = look
  const light = colours(look, "light", app)
  const dark = colours(look, "dark", app)
  const radius = RADII.find((item) => item.name === shownRadius(look))
  if (tokens.radius !== null) light.radius = `${tokens.radius}rem`
  else if (radius) light.radius = radius.value
  if (tokens.spacing !== null) light.spacing = `${tokens.spacing}rem`
  if (tokens.shadow) Object.assign(light, shadowVars(tokens.shadow))
  const sans = fontOf(look.font)
  const heading = look.fontHeading === "inherit" ? sans : (fontOf(look.fontHeading) ?? sans)
  return {
    light,
    dark,
    sans: family(sans),
    heading: family(heading),
    load: [...new Set([sans?.title, heading?.title].filter((title) => title !== undefined))],
    tracking: tokens.tracking === null ? null : `${tokens.tracking}em`,
  }
}

export const previewOf = (look: Look): Preview => ({
  style: look.style,
  menuColor: look.menuColor as MenuColor | null,
  shadows: look.tokens.shadow !== null,
})

/** The variables for `@theme inline`, needed when the look is written down. */
export function themeVars(look: Look, shown: Shown): Vars {
  const vars: Vars = {}
  if (shown.sans) vars["font-sans"] = shown.sans
  if (shown.heading) vars["font-heading"] = shown.heading
  if (look.tokens.shadow) for (const size of Object.keys(SHADOWS)) vars[`shadow-${size}`] = `var(--shadow-${size})`
  return vars
}

export function toCss(look: Look, app: AppConfig) {
  const shown = show(look, app)
  const block = (selector: string, vars: Vars) => {
    const lines = Object.entries(vars).map(([name, value]) => `  --${name}: ${value};`)
    return lines.length ? `${selector} {\n${lines.join("\n")}\n}\n` : ""
  }
  return [
    shown.load.map((name) => `@import url("${fontUrl(name)}");\n`).join(""),
    block("@theme inline", themeVars(look, shown)),
    block(":root", shown.light),
    block(".dark", shown.dark),
    shown.tracking ? `body {\n  letter-spacing: ${shown.tracking};\n}\n` : "",
  ]
    .filter(Boolean)
    .join("\n")
}

export const fontUrl = (title: string) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(title)}:wght@400;500;600;700&display=swap`

/** What of the app's own look is known, in the words of create. */
export type Own = { [key in Choice]: string | null }

/** The code of ui.shadcn.com/create for what is shown now. Fine adjustments have no place in it. */
export function toCode(look: Look, own: Own) {
  const pick = (key: Choice) => look[key] ?? own[key] ?? undefined
  const baseColor = pick("baseColor")
  const theme = pick("theme") ?? baseColor
  return encodePreset({
    style: styles.includes(pick("style") ?? "") ? pick("style") : "vega",
    baseColor, theme,
    chartColor: pick("chartColor") ?? theme,
    font: pick("font"),
    fontHeading: pick("fontHeading") ?? "inherit",
    iconLibrary: pick("iconLibrary"),
    radius: radiusOf(look) ?? own.radius ?? "default",
    menuColor: pick("menuColor"),
    menuAccent: pick("menuAccent"),
  } as Parameters<typeof encodePreset>[0])
}

/** Reads a code, an address of create with one in it, or a `shadcn` command. */
export function fromCode(text: string): Look | null {
  const code = text.match(/preset[=\s]+([ab][0-9A-Za-z]{1,9})\b/)?.[1] ?? text.trim().match(/^[ab][0-9A-Za-z]{1,9}$/)?.[0]
  const config = code ? decodePreset(code) : null
  if (!config) return null
  return {
    ...OWN,
    ...config,
    chartColor: config.chartColor ?? null,
  }
}
