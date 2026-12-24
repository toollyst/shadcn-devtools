/** From what was chosen to the variables that show it. No DOM here, so that it can be tested. */
import looks from "../../data/looks.json" with { type: "json" }
import othersJson from "../../data/others.json" with { type: "json" }
import type { Others } from "../core/others.ts"
import type { Vars } from "../core/css.ts"
import type { MenuColor } from "../core/restyle.ts"
import type { AppConfig, Preview } from "../protocol.ts"
import { greysFrom, hex, isMade, parse, themeFrom } from "./made.ts"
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
/**
 * The template, which is `style`, and the settings changed in it: every other choice of
 * ui.shadcn.com/create, and `tokens` for what create does not have. A theme may be one by others.
 * A color of one's own stands as itself: `oklch(…)`.
 * Null leaves the template's own, or the app's.
 */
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
/** One of create's, or one made of a color of one's own, whose name is that color. */
export const themeOf = (name: string | null): Theme | undefined =>
  isMade(name) ? { name, title: hex(parse(name)), ...themeFrom(parse(name)) } : themes.find((theme) => theme.name === name)
const greysOf = (name: string | null): Theme | undefined =>
  isMade(name) ? { name, title: hex(parse(name)), ...greysFrom(parse(name), themeOf("neutral")!) } : themeOf(name)
/** Looks and themes by others. A look stands in the place of a style, a theme in that of a theme. */
export const others = othersJson as unknown as Others
export const otherLook = (name: string | null) => others.looks.find((look) => look.name === name)
export const otherTheme = (name: string | null) => others.themes.find((theme) => theme.name === name)
export const fontOf = (name: string | null) => fonts.find((font) => font.name === name)
const COLOURED = Object.keys(themeOf("blue")!.light)

const without = (vars: Vars, gone: (name: string) => boolean) => Object.fromEntries(Object.entries(vars).filter(([name]) => !gone(name)))

/** Changes a setting. What was set before in the place of what it brings gives way to it. */
export function changed(look: Look, key: Choice, value: string | null): Look {
  const by = key === "theme" ? otherTheme(value) : undefined
  if (by) {
    // A theme by others is more than its colors.
    const { light } = by
    const { radius, spacing, tracking, shadow } = look.tokens
    return {
      ...look, theme: value, baseColor: null, chartColor: null,
      ...(named(light["font-sans"]) ? { font: null, fontHeading: null } : {}),
      radius: light.radius ? null : look.radius,
      tokens: {
        light: {}, dark: {}, radius: light.radius ? null : radius, spacing: light.spacing ? null : spacing,
        tracking: light["letter-spacing"] ? null : tracking, shadow: "shadow-blur" in light ? null : shadow,
      },
    }
  }
  const brings: Partial<Record<Choice, (name: string) => boolean>> = {
    baseColor: (name) => !COLOURED.includes(name),
    theme: (name) => COLOURED.includes(name),
    chartColor: (name) => name.startsWith("chart-"),
    menuAccent: (name) => name === "accent" || name === "accent-foreground",
  }
  const gone = brings[key] ?? (() => false)
  return { ...look, [key]: value, tokens: { ...look.tokens, light: without(look.tokens.light, gone), dark: without(look.tokens.dark, gone) } }
}

/** One of create's sizes where it is as large as one, so that a code can carry it. */
export function rounded(look: Look, value: number): Look {
  const size = RADII.find((item) => Number.parseFloat(item.value) === value)?.name ?? null
  const known = size !== null && radiusOf({ ...look, radius: size }) === size
  return { ...look, radius: known ? size : null, tokens: { ...look.tokens, radius: known ? null : value } }
}

/** The template alone, with nothing changed. */
export const template = (look: Look): Look => ({ ...OWN, style: look.style })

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

const SETTINGS = ["baseColor", "theme", "chartColor", "font", "fontHeading", "iconLibrary", "radius", "menuColor", "menuAccent"] as const
const fine = ({ light, dark, ...rest }: Tokens) => Object.keys(light).length + Object.keys(dark).length + Object.values(rest).filter((value) => value !== null).length

/** How many settings of the template were changed. */
export const edits = (look: Look) => SETTINGS.filter((key) => look[key] !== null).length + fine(look.tokens)

/** The template's name; `own` is the style the app has already. */
export function nameOf(look: Look, own: string | null = null) {
  const style = look.style ?? own
  return style ? styleTitle(style) : "Your app"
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
  const base = greysOf(look.baseColor)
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
  const sans = fontOf(look.font)
  const forHeading = look.fontHeading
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
  const pick = (key: Choice) => look[key] ?? own[key] ?? undefined
  const known = (name: string | undefined) => (themes.some((theme) => theme.name === name) ? name : undefined)
  const baseColor = known(pick("baseColor")) ?? known(own.baseColor ?? undefined) ?? (look.baseColor ? "neutral" : undefined)
  const theme = known(pick("theme")) ?? baseColor
  return encodePreset({
    style: styles.includes(pick("style") ?? "") ? pick("style") : "vega",
    baseColor, theme,
    chartColor: known(pick("chartColor")) ?? theme,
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
    [look.baseColor, look.theme, look.chartColor].some(isMade) ? "colors of your own" : undefined,
    fine(look.tokens) ? "single colors, spacing or shadows you set" : undefined,
  ].filter((title) => title !== undefined)

/** Leaves out what the app is already, so that only what differs counts as changed. */
export function beyondOwn(look: Look, own: Own): Look {
  const next = { ...look }
  if (next.chartColor === next.theme) next.chartColor = null
  for (const key of ["style", ...SETTINGS] as const) if (next[key] === own[key]) next[key] = null
  return next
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
