/** From what was chosen to the variables that show it. No DOM here, so that it can be tested. */
import looks from "../../data/looks.json" with { type: "json" }
import othersJson from "../../data/others.json" with { type: "json" }
import type { Others } from "../core/others.ts"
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
  /** Fonts chosen over whatever the look brings. */
  font: string | null
  fontHeading: string | null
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

export const NO_TOKENS: Tokens = { light: {}, dark: {}, radius: null, spacing: null, tracking: null, shadow: null, font: null, fontHeading: null }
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
/** Looks and themes by others. A look stands in the place of a style, a theme in that of a theme. */
export const others = othersJson as unknown as Others
export const otherLook = (name: string | null) => others.looks.find((look) => look.name === name)
export const otherTheme = (name: string | null) => others.themes.find((theme) => theme.name === name)
export const fontOf = (name: string | null) => fonts.find((font) => font.name === name)
const COLOURED = Object.keys(themeOf("blue")!.light)

/**
 * Takes a look or a theme by others, or puts it off when it is the one shown. It brings its own
 * colours, fonts and corners, so what was chosen of create's gives way; your own edits stay on top.
 */
export function takeOther(look: Look, kind: "style" | "theme", name: string): Look {
  const own = { baseColor: null, theme: null, chartColor: null, font: null, fontHeading: null, radius: null }
  return look[kind] === name ? { ...look, [kind]: null } : { ...look, ...own, [kind]: name }
}

/** Which look or theme by others a choice comes from, where create's own is not chosen. */
export function broughtBy(look: Look, key: Choice): string | null {
  if (look[key] !== null) return null
  const style = otherLook(look.style)
  const theme = otherTheme(look.theme)
  if (key === "baseColor" || key === "theme" || key === "chartColor") return theme?.title ?? (style && "primary" in style.light ? style.title : null)
  if (key === "radius") return theme?.light.radius ? theme.title : style?.light.radius ? style.title : null
  if (key === "font" || (key === "fontHeading" && look.font === null)) return named(theme?.light["font-sans"]) ? theme!.title : named(style?.theme["font-sans"]) ? style!.title : null
  return null
}

const said = (name: string) => name.replace(/(^|-)(\w)/g, (_, dash, letter) => (dash ? " " : "") + letter.toUpperCase())
export const styleTitle = (name: string) => otherLook(name)?.title ?? said(name)
export const themeTitle = (name: string) => otherTheme(name)?.title ?? themeOf(name)?.title ?? said(name)

/** How many things were adjusted by hand. */
export const edits = ({ light, dark, ...rest }: Tokens) =>
  Object.keys(light).length + Object.keys(dark).length + Object.values(rest).filter((value) => value !== null).length

export function nameOf(look: Look) {
  const parts = [look.style && styleTitle(look.style), (look.theme ?? look.baseColor) && themeTitle((look.theme ?? look.baseColor)!)].filter(Boolean)
  if (parts.length) return parts.join(", ")
  return JSON.stringify(look) === JSON.stringify(OWN) ? "Your own look" : "Your look, changed"
}

/** As create does: Lyra and Sera have no radius, Rhea has no large one. */
export function radiusOf({ style, radius }: Look) {
  if (style === "lyra" || style === "sera") return "none"
  if (style === "rhea" && radius === "large") return "medium"
  return radius
}

/** Create's "default" is as round as "medium", though it has a code of its own. */
export const shownRadius = (look: Look) => (radiusOf(look) === "default" ? "medium" : radiusOf(look))

/** What a theme by others says beyond its colours. */
const BEYOND = /^(font-|shadow-|letter-spacing$|spacing$|radius$|tracking-)/

const only = (vars: Vars, test: (name: string) => boolean) =>
  Object.fromEntries(Object.entries(vars).filter(([name]) => name !== "radius" && test(name)))

/** The colours of one mode, as shadcn's buildRegistryTheme puts them together. */
function colours(look: Look, mode: "light" | "dark", app: AppConfig): Vars {
  const theirs = otherLook(look.style)?.[mode] ?? {}
  const vars: Vars = { ...theirs }
  if (mode === "light" || look.radius) delete vars.radius
  const given = otherTheme(look.theme)
  const base = themeOf(look.baseColor)
  const theme = themeOf(look.theme)
  // Without a theme chosen, the app keeps its own main colour and charts.
  if (base) Object.assign(vars, only(base[mode], (name) => Boolean(theme || given) || !COLOURED.includes(name)))
  if (theme) Object.assign(vars, only(theme[mode], () => true))
  if (given) for (const [name, value] of Object.entries(given[mode])) if (!BEYOND.test(name)) vars[name] = value
  // Red words on light red in some looks, white ones on red in every theme.
  const onRed = "destructive-foreground"
  if (given && Number(/^oklch\(\S+ ([\d.]+)/.exec(theirs[onRed] ?? "")?.[1]) > 0.1) vars[onRed] = theirs[onRed]!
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

/** The shadows of a theme of tweakcn, put together as it does it. */
function themeShadows(vars: Vars): Vars {
  const px = (name: string, otherwise: string) => vars[`shadow-${name}`] ?? otherwise
  const [x, y, blur, spread] = [px("offset-x", "0"), px("offset-y", "1px"), px("blur", "3px"), px("spread", "0px")]
  const strength = Number.parseFloat(px("opacity", "0.1"))
  const color = (times: number) => `color-mix(in oklab, ${px("color", "oklch(0 0 0)")} ${round(Math.min(strength * times, 1) * 100)}%, transparent)`
  const first = (times: number) => `${x} ${y} ${blur} ${spread} ${color(times)}`
  const second = (down: string, soft: string) => `${first(1)}, ${x} ${down} ${soft} ${Number.parseFloat(spread) - 1}px ${color(1)}`
  return {
    "shadow-2xs": first(0.5), "shadow-xs": first(0.5), "shadow-sm": second("1px", "2px"), "shadow-md": second("2px", "4px"),
    "shadow-lg": second("4px", "6px"), "shadow-xl": second("8px", "10px"), "shadow-2xl": first(2.5),
  }
}
const hasShadows = (look: Look) => "shadow-blur" in (otherTheme(look.theme)?.light ?? {})

/** The first name in a list of fonts, unless it is a variable. */
const named = (value: string | undefined) => (!value || value.includes("var(") ? null : value)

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
  const by = otherLook(look.style)
  const theme = otherTheme(look.theme)
  if (tokens.radius !== null) light.radius = `${tokens.radius}rem`
  else if (radius) light.radius = radius.value
  else if (theme?.light.radius ?? by?.light.radius) light.radius = (theme?.light.radius ?? by?.light.radius)!
  if (tokens.spacing !== null) light.spacing = `${tokens.spacing}rem`
  else if (theme?.light.spacing) light.spacing = theme.light.spacing
  if (tokens.shadow) Object.assign(light, shadowVars(tokens.shadow))
  else if (theme && hasShadows(look)) {
    Object.assign(light, themeShadows(theme.light))
    Object.assign(dark, themeShadows({ ...theme.light, ...theme.dark }))
  }
  const sans = fontOf(tokens.font ?? look.font)
  const forHeading = tokens.fontHeading ?? look.fontHeading
  const heading = forHeading === "inherit" ? sans : (fontOf(forHeading) ?? sans)
  const sansOf = family(sans) ?? named(theme?.light["font-sans"]) ?? named(by?.theme["font-sans"])
  const tracking = theme?.light["letter-spacing"]
  return {
    light,
    dark,
    sans: sansOf,
    heading: family(heading) ?? (theme ? sansOf : named(by?.theme["font-heading"])),
    load: [...new Set([sans?.title, heading?.title, ...((!sans && (theme ?? by)?.fonts) || [])].filter((title) => title !== undefined))],
    tracking: tokens.tracking !== null ? `${tokens.tracking}em` : tracking && /^-?[\d.]+em$/.test(tracking) && Number.parseFloat(tracking) ? tracking : null,
  }
}

export const previewOf = (look: Look): Preview => ({
  style: look.style,
  menuColor: look.menuColor as MenuColor | null,
  shadows: look.tokens.shadow !== null || hasShadows(look),
})

/** The variables for `@theme inline`, needed when the look is written down. */
export function themeVars(look: Look, shown: Shown): Vars {
  const vars: Vars = { ...otherLook(look.style)?.theme }
  if (shown.sans) vars["font-sans"] = shown.sans
  if (shown.heading) vars["font-heading"] = shown.heading
  if (previewOf(look).shadows) for (const size of Object.keys(SHADOWS)) vars[`shadow-${size}`] = `var(--shadow-${size})`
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
    otherLook(look.style)?.css ?? "",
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
  const fine: Partial<Record<Choice, string | null>> = { font: look.tokens.font, fontHeading: look.tokens.fontHeading }
  const pick = (key: Choice) => fine[key] ?? look[key] ?? own[key] ?? undefined
  const baseColor = pick("baseColor")
  const wanted = pick("theme")
  const theme = themeOf(wanted ?? null) ? wanted : baseColor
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

/** Names of what is shown that no code of create can say. */
export const beyondCode = (look: Look) =>
  [
    look.style === "new-york" ? "New York" : otherLook(look.style)?.title,
    otherTheme(look.theme)?.title,
    edits({ ...look.tokens, font: null, fontHeading: null }) ? "your fine adjustments" : undefined,
  ].filter((title) => title !== undefined)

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
