/** The select of templates, shadcn's own and by others, and below it the settings of the one chosen. */
import { contrast, read, write, type Oklch } from "./color.ts"
import { mode, variable } from "./dress.ts"
import {
  BASE_COLORS, beyondCode, broughtBy, edits, fontOf, fonts, ICONS, MENUS, otherLook, others, RADII, shownRadius, styles, styleTitle, themeOf, themes, themeTitle, toCode,
  type Choice, type Shadow,
} from "./look.ts"
import { hex, isMade, name as nameOfColour, parse, TINT } from "./made.ts"
import { mark } from "./marks.ts"
import { state, touched } from "./state.ts"
import { countFiles, dot, icon, segments, slider, text } from "./ui.ts"

const TITLES: Record<Choice, string> = {
  style: "Template",
  baseColor: "Base color", theme: "Theme", chartColor: "Chart color", font: "Font", fontHeading: "Heading font",
  iconLibrary: "Icons", radius: "Radius", menuColor: "Menu", menuAccent: "Menu accent",
}
/** In the panel the title of the group says the rest. */
const NAMES: Partial<Record<Choice, string>> = { baseColor: "Base", chartColor: "Charts", font: "Body", fontHeading: "Headings", menuColor: "Style", menuAccent: "Accent" }
type Detail = Exclude<Choice, "style">
type Option = { value: string | null; title: string; sub?: string; hint?: string; after?: string; family?: string }
type Group = { title?: string; options: Option[] }

const capital = (name: string) => name[0]!.toUpperCase() + name.slice(1)
/** The font that a row of fonts stands for: its value is written in it. */
const faceOf = (key: Choice) => {
  const body = getComputedStyle(document.body).fontFamily
  return key === "font" ? body : key === "fontHeading" ? variable("font-heading") || body : ""
}

function titleOf(key: Detail, value: string): string {
  if (key === "baseColor" || key === "theme" || key === "chartColor") return themeTitle(value)
  if (key === "font" || key === "fontHeading") return value === "inherit" ? "Same as body" : (fontOf(value)?.title ?? value)
  if (key === "menuColor") return MENUS.find((item) => item.name === value)?.title ?? value
  return capital(value)
}

/** What stands at the end of a row: how things are on the page now, chosen or not. */
function glyphOf(key: Detail) {
  if (key === "baseColor") return dot("var(--muted-foreground)")
  if (key === "theme") return dot("var(--primary)")
  if (key === "chartColor") return dot("var(--chart-2, var(--primary))")
  return ""
}

/** What a setting is when nothing is changed in it. */
function asItComes(key: Detail, look = state.saved.look) {
  const from = broughtBy({ ...look, [key]: null }, key)
  const own = state.own[key]
  if (from) return from
  if (key === "chartColor") return "Same as theme"
  if (own) return titleOf(key, own)
  return key.startsWith("font") ? getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "") : "As in your app"
}

const isChanged = (key: Detail) => state.saved.look[key] !== null
const back = (keys: string, on: boolean) => (on ? `<button class="mini back" data-back="${keys}" aria-label="Back to the template's">${icon("reset")}</button>` : "")
const lock = (key: Detail) => {
  const on = state.saved.locks.includes(key)
  return `<button class="mini lock" data-lock="${key}" aria-pressed="${on}" aria-label="Lock ${TITLES[key].toLowerCase()}">${icon(on ? "locked" : "unlocked")}</button>`
}

/** The whole row opens; the few buttons on it lie above that. */
/** The row that something open belongs to: a color of one's own to that of its list. */
export const rowOf = (id: string | null) => id?.replace(/^own:/, "choice:") ?? null
const line = (id: string, label: string, changes: boolean, inside: string) =>
  `<div class="row" ${changes ? "data-changed" : ""}><button class="open" data-fly="${id}" aria-expanded="${state.fly === id || rowOf(state.fly) === id}" aria-label="${text(label)}"></button>${inside}</div>`

const select = () => `<span class="more">${icon("select")}</span>`

/** What can be done to a row, seen when it is pointed at. */
const acts = (inside: string) => `<span class="acts">${inside}</span>`

/** What a row says and shows at its end. */
function shownIn(key: Choice) {
  const { look } = state.saved
  if (key !== "style") return { title: isChanged(key) ? titleOf(key, look[key]!) : asItComes(key), glyph: glyphOf(key) || select(), face: faceOf(key) }
  const style = look.style ?? state.own.style
  return { title: style ? styleTitle(style) : "Your app", glyph: (style && mark(style)) || select(), face: "" }
}

/** The first of the rows, and like the others: what is chosen in it sets all those below. */
function templateRow() {
  const on = edits(state.saved.look) > 0
  const { title, glyph } = shownIn("style")
  const clear = on ? `<button class="mini back" data-do="clear" aria-label="Take off your changes">${icon("reset")}</button>` : ""
  return line("choice:style", `Template: ${title}`, on, `<span class="name label">Template</span><span class="value" aria-live="polite" ${state.waiting ? "data-waiting" : ""}>${text(title)}</span>${acts(clear)}<span class="end">${glyph}</span>`)
}

function row(key: Detail) {
  const on = isChanged(key)
  const { title, glyph, face } = shownIn(key)
  return line(`choice:${key}`, `${TITLES[key]}: ${title}`, on, `<span class="name label">${NAMES[key] ?? TITLES[key]}</span><span class="value" ${face ? `style="font-family:${text(face)}"` : ""}>${text(title)}</span>${acts(lock(key) + back(key, on))}<span class="end">${glyph}</span>`)
}
const group = (rows: string) => `<div class="group">${rows}</div>`

/** A section, which folds. Those for the few who go that far are folded at first. */
const section = (name: string, title: string, changes: boolean, inside: () => string, rare = false) => {
  const open = state.saved.turned.includes(name) === rare
  return `<div class="group"><button class="fold" data-unfold="${name}" aria-expanded="${open}" ${changes ? "data-changed" : ""}><span class="name">${title}</span>${icon("fold")}</button>${open ? `<div class="inside">${inside()}</div>` : ""}</div>`
}

export function settings() {
  const { look } = state.saved
  const { tracking, spacing, shadow } = look.tokens
  const known = state.server.files.some((file) => file.installed)
  const any = (...keys: Detail[]) => keys.some(isChanged)
  return `${group(templateRow() + (known ? "" : '<p class="note">No shadcn/ui component on this page yet</p>'))}
    ${section("palette", "Colors", any("baseColor", "theme", "chartColor"), () => row("baseColor") + row("theme") + row("chartColor"))}
    ${section("type", "Typography", any("font", "fontHeading") || tracking !== null, () => row("font") + row("fontHeading") + slider("tracking", "Tracking", tracking ?? 0, [-0.05, 0.1, 0.005], { unit: "em", back: back("tracking", tracking !== null), changed: tracking !== null }))}
    ${section("shape", "Icons and shape", any("iconLibrary", "radius") || look.tokens.radius !== null || spacing !== null, () => row("iconLibrary") + radiusSlider() + slider("spacing", "Spacing", spacing ?? (Number.parseFloat(variable("spacing")) || 0.25), [0.15, 0.35, 0.005], { unit: "rem", back: back("spacing", spacing !== null), changed: spacing !== null }))}
    ${section("menus", "Menus", any("menuColor", "menuAccent"), () => row("menuColor") + row("menuAccent"))}
    ${section("shadow", "Shadow", shadow !== null, shadowPart, true)}
    ${section("colors", "Palette", Object.keys(look.tokens[mode()]).length > 0, colorsPart, true)}`
}

/** Colours that belong together: a ground, and the text on it. */
const GROUPS: Array<[title: string, pairs: Array<[title: string, back: string, front?: string]>]> = [
  ["Surfaces", [["Page", "background", "foreground"], ["Muted", "muted", "muted-foreground"], ["Card", "card", "card-foreground"], ["Popover", "popover", "popover-foreground"]]],
  ["Actions", [["Primary", "primary", "primary-foreground"], ["Secondary", "secondary", "secondary-foreground"], ["Accent", "accent", "accent-foreground"], ["Destructive", "destructive", "destructive-foreground"]]],
  ["Lines", [["Border", "border"], ["Input", "input"], ["Focus ring", "ring"]]],
  ["Charts", [["Chart 1", "chart-1"], ["Chart 2", "chart-2"], ["Chart 3", "chart-3"], ["Chart 4", "chart-4"], ["Chart 5", "chart-5"]]],
  ["Sidebar", [["Sidebar", "sidebar", "sidebar-foreground"], ["Primary", "sidebar-primary", "sidebar-primary-foreground"], ["Accent", "sidebar-accent", "sidebar-accent-foreground"], ["Border", "sidebar-border"], ["Focus ring", "sidebar-ring"]]],
]
const PAIRS = GROUPS.flatMap(([, pairs]) => pairs)
const BLACK: Oklch = { l: 0, c: 0, h: 0, a: 1 }
/** What a color of one's own begins with: how things are on the page now. */
const FROM: Record<string, string> = { baseColor: "muted-foreground", theme: "primary", chartColor: "chart-2" }
/** By the name of its variable; `@theme` and the like are colors of one's own that stand for a setting. */
export const colour = (name: string) => {
  const { color } = state
  const key = name.slice(1) as Choice
  const made = name[0] === "@" ? state.saved.look[key] : null
  const value = isMade(made) ? parse(made) : (read(`var(--${name[0] === "@" ? FROM[key] : name})`, document.body) ?? BLACK)
  // A grey says nothing of its hue, but the hand had one.
  return color?.name === name && write(color.value) === write({ ...value, h: value.c ? value.h : color.value.h }) ? color.value : value
}
const ratioOf = (back: string, front: string) => contrast(colour(front), colour(back), colour("background"))
const isSet = (name: string) => name in state.saved.look.tokens[mode()]

/** All of them in a few lines, to be seen at once. The name of the one pointed at stands in the place of the title. */
function colorsPart() {
  return GROUPS.map(([title, pairs]) => {
    const chips = pairs
      .filter(([, ground]) => variable(ground))
      .map(([name, ground, front]) => {
        const both = front && variable(front) ? front : undefined
        const on = [ground, both].some((key) => key && isSet(key))
        return `<button class="chip" data-fly="color:${ground}" aria-expanded="${state.fly === `color:${ground}`}" aria-label="${title}: ${name}" ${on ? "data-changed" : ""} style="background:var(--${ground});${both ? `color:var(--${both})` : ""}">${both ? "Aa" : ""}<span class="said">${name}</span></button>`
      })
    return chips.length ? `<div class="row"><span class="name label">${title}</span><span class="chips">${chips.join("")}</span></div>` : ""
  }).join("")
}

export const SHADOW: Shadow = { strength: 1, distance: 1, blur: 1, color: "oklch(0 0 0)" }

function shadowPart() {
  const { shadow } = state.saved.look.tokens
  const shade = shadow ?? SHADOW
  const part = (key: keyof Shadow, title: string, value: number, range: [number, number, number], unit: string) => {
    const on = shade[key] !== SHADOW[key]
    return slider(key, title, value, range, { unit, back: back(`shadow.${key}`, on), changed: on })
  }
  return (
    part("strength", "Strength", shade.strength, [0, 5, 0.1], "×") +
    part("distance", "Distance", shade.distance, [0, 4, 0.1], "×") +
    part("blur", "Blur", shade.blur, [0, 4, 0.1], "×") +
    part("color", "Hue", (read(shade.color, document.body) ?? BLACK).h, [0, 360, 1], "°")
  )
}

function radiusSlider() {
  const { look } = state.saved
  const style = look.style ?? state.own.style ?? ""
  const flat = ["lyra", "sera"].includes(style)
  const size = look.tokens.radius ?? (look.radius ? Number.parseFloat(RADII.find((item) => item.name === shownRadius(look))!.value) : Number.parseFloat(variable("radius")) || 0)
  const on = look.radius !== null || look.tokens.radius !== null
  return slider("radius", "Radius", flat ? 0 : size, [0, 2, 0.025], { unit: "rem", lock: lock("radius"), back: back("radius", on), changed: on, off: flat ? `None in ${styleTitle(style)}` : "" })
}

// --- what opens at a row -----------------------------------------------------

const bands = (vars: Record<string, string>, names: string[]) => `<span class="bands">${names.map((name) => `<i style="background:${text(vars[name] ?? "none")}"></i>`).join("")}</span>`

/** What the options are set against: the look taken, not the one tried on. */
const lookOf = () => state.before ?? state.saved.look

function optionsOf(key: Choice): Group[] {
  const now = mode()
  const chosen = lookOf().baseColor ?? state.server.app.baseColor
  const base = BASE_COLORS.includes(chosen ?? "") ? chosen! : "neutral"
  const coloured = themes.filter((theme) => theme.name === base || !BASE_COLORS.includes(theme.name))
  const ofShadcn = (names: string[]) => coloured.map((theme) => ({ value: theme.name, title: theme.title, after: bands(theme[now], names) }))
  const inFont = fonts.map((font) => ({ value: font.name, title: font.title, family: `"sdt ${font.title}", system-ui` }))
  switch (key) {
    case "style": {
      return [
        { title: "Official", options: styles.map((value) => ({ value, title: styleTitle(value), after: mark(value) })) },
        { title: "Community", options: others.looks.map(({ name, title, repo }) => ({ value: name, title, hint: `By ${repo.split("/")[0]}`, after: mark(name) })) },
      ]
    }
    case "theme":
      return [
        { title: "Official", options: ofShadcn(["primary", "chart-1", "chart-3", "chart-5"]) },
        { title: "By tweakcn", options: others.themes.map((theme) => ({ value: theme.name, title: theme.title, after: bands({ ...theme.light, ...theme[now] }, ["primary", "accent", "secondary", "background"]) })) },
      ]
    case "chartColor": return [{ options: ofShadcn(["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) }]
    case "baseColor": return [{ options: BASE_COLORS.map((name) => ({ value: name, title: themeOf(name)!.title, after: dot(themeOf(name)![now]["muted-foreground"]!) })) }]
    case "font": return [{ options: inFont }]
    case "fontHeading": return [{ options: [{ value: "inherit", title: "Same as body" }, ...inFont] }]
    case "iconLibrary": return [{ options: ICONS.map((value) => ({ value, title: capital(value) })) }]
    case "radius": return []
    case "menuColor": return [{ options: MENUS.map((item) => ({ value: item.name, title: item.title })) }]
    case "menuAccent": return [{ options: [{ value: "subtle", title: "Subtle" }, { value: "bold", title: "Bold" }] }]
  }
}

/** The options as they stand in the list. What it is with nothing changed is marked among them, as no value. */
function groupsOf(key: Choice): Group[] {
  const groups = optionsOf(key).filter(({ options }) => options.length)
  const own = key !== "style" && broughtBy({ ...lookOf(), [key]: null }, key) ? null : state.own[key]
  const known = groups.some(({ options }) => options.some(({ value }) => value === own))
  const all = groups.map((group) => ({ ...group, options: group.options.map((option) => (option.value === own ? { ...option, value: null } : option)) }))
  return known || !groups.length ? all : [{ options: [{ value: null, title: key === "style" ? "Your app" : asItComes(key, lookOf()) }] }, ...all]
}
const RAINBOW = "conic-gradient(#f43f5e,#eab308,#22c55e,#06b6d4,#6366f1,#ec4899,#f43f5e)"
/** Beside the presets a color of one's own, for the settings that are one. */
export const takesOwn = (key: Choice) => key in FROM
function ownOption(key: Choice): Group[] {
  if (!takesOwn(key)) return []
  const now = lookOf()[key]
  return [{ options: [{ value: "own", title: isMade(now) ? hex(parse(now)) : "Your own color…", after: dot(isMade(now) ? now : RAINBOW) }] }]
}
/** As an id, which may hold no spaces: a color of one's own is written with some. */
const idOf = (value: string | null) => `option-${(value ?? "").replace(/[^\w-]+/g, "-")}`
/** What was typed, where it is a color. */
export function typed(text: string): Oklch | null {
  const code = text.trim()
  if (/^[a-z]*$/i.test(code) && !/^([\da-f]{3}|[\da-f]{6})$/i.test(code) && !CSS.supports("color", code)) return null
  return read(/^([\da-f]{3}|[\da-f]{6})$/i.test(code) ? `#${code}` : code, document.body)
}
export const ownFrom = (key: Choice, value: Oklch) => nameOfColour(key === "baseColor" ? { l: 0.556, c: Math.min(value.c, TINT), h: value.h } : value)

/** To go from one to the next without opening the list. */
export const valuesOf = (key: Choice) => groupsOf(key).flatMap(({ options }) => options.map(({ value }) => value))

function choiceFly(key: Choice) {
  const look = lookOf()
  const groups = [...ownOption(key), ...groupsOf(key)]
  const many = groups.reduce((sum, { options }) => sum + options.length, 0) > 10
  const query = state.query.trim().toLowerCase()
  const option = ({ value, title, sub, hint, after = "", family }: Option) => {
    const on = value === "own" ? isMade(look[key]) : value === look[key]
    return `<button role="option" tabindex="-1" id="${idOf(value)}" data-choice="${key}" data-value="${value ?? ""}" aria-selected="${on}" ${(value ?? "") === state.active ? "data-active" : ""} ${hint ? `title="${text(hint)}"` : ""}><span class="tick">${on ? icon("check") : ""}</span><span class="said-as"><span class="name" ${family ? `style="font-family:${text(family)}"` : ""}>${text(title)}</span>${sub ? `<small>${text(sub)}</small>` : ""}</span>${after}</button>`
  }
  const found = groups
    .map(({ title, options }) => ({ title, options: options.filter((option) => `${option.title} ${option.sub ?? ""}`.toLowerCase().includes(query)) }))
    .filter(({ options }) => options.length)
  const color = takesOwn(key) && query ? typed(query) : null
  if (color) found.push({ title: undefined, options: [{ value: ownFrom(key, color), title: hex(color), after: dot(write(color)) }] })
  // Lies on the value of the row: with many options a line to type into, which says the same; else the option chosen.
  const { title: now, glyph, face } = shownIn(key)
  const head = `<div class="head"><span class="tick">${icon("find")}</span><input type="text" data-search ${face ? `style="--face:${text(face)}"` : ""} value="${text(state.query)}" placeholder="${text(now)}" aria-label="Find a ${TITLES[key].toLowerCase()}${takesOwn(key) ? ", or type a color" : ""}" role="combobox" aria-expanded="true" aria-controls="options" aria-activedescendant="${idOf(state.active)}" spellcheck="false" autocomplete="off"><button class="end" tabindex="-1" data-fly="choice:${key}" aria-label="Close">${glyph}</button></div>`
  return `${many ? head : ""}
    <div class="list" id="options" role="listbox" tabindex="-1" aria-label="${TITLES[key]}" ${many ? "" : `aria-activedescendant="${idOf(state.active)}"`}>${found.map(({ title, options }) => `${title ? `<h2>${title}</h2>` : ""}${options.map(option).join("")}`).join("") || '<p class="note">No match</p>'}</div>`
}

/** The colour being edited, of the pair whose list stands open. */
export function editing() {
  const { fly: id } = state
  if (id?.startsWith("own:")) return { ground: `@${id.slice(4)}`, front: undefined, name: `@${id.slice(4)}` }
  if (!id?.startsWith("color:")) return null
  const ground = id.slice(6)
  const front = PAIRS.find(([, name]) => name === ground)?.[2]
  const both = front && variable(front) ? front : undefined
  return { ground, front: both, name: state.face === "front" && both ? both : ground }
}
/** As far as the field goes to the right: the most colour a screen of today shows. */
export const MOST = 0.32

function colorFly() {
  const { ground, front, name } = editing()!
  const value = colour(name)
  const key = name[0] === "@" ? (name.slice(1) as Choice) : null
  const ratio = front ? ratioOf(ground, front) : null
  const solid = write({ ...value, a: 1 })
  const reset = !key && isSet(name) ? `<button class="mini" data-back="${name}" data-tip="Back to the template's" aria-label="Back to the template's">${icon("reset")}</button>` : ""
  const pipette = "EyeDropper" in window ? `<button class="mini" data-do="pipette" data-tip="Pick from the screen" aria-label="Pick from the screen">${icon("pipette")}</button>` : ""
  const presets = key ? `<button class="mini" data-fly="choice:${key}" data-tip="Presets" aria-label="Presets">${icon("select")}</button>` : ""
  const hue = `<div class="hue">${slider("h", "Hue", value.h, [0, 360, 1])}</div>`
  // Greys take a hue and a little strength; how light they are is theirs.
  const body = key === "baseColor"
    ? `${hue}<div class="tint" style="--now:oklch(0.6 ${TINT * 2} ${value.h})">${slider("c", "Tint", Math.min(value.c, TINT), [0, TINT, 0.001])}</div>`
    : `<div class="field" data-field tabindex="0" role="group" aria-label="Lightness and color, with the arrow keys"><canvas width="80" height="44"></canvas><i style="left:clamp(8px,${(Math.min(value.c / MOST, 1) * 100).toFixed(1)}%,100% - 8px);top:clamp(8px,${((1 - value.l) * 100).toFixed(1)}%,100% - 8px);background:${solid}"></i></div>
      ${hue}${key ? "" : `<div class="alpha" style="--now:${solid}">${slider("a", "Opacity", value.a * 100, [0, 100, 1])}</div>`}`
  return `<div class="head"><span class="tick">${dot(write(value))}</span><input type="text" data-text-of="${name}" value="${hex(value)}" aria-label="Color, in any way CSS writes one" spellcheck="false" autocomplete="off">${reset}${pipette}${presets}</div>
  <div class="picker">
    ${front ? segments("face", [["back", "Background"], ["front", "Text"]], state.face, "Which of the two") : ""}
    ${body}
    ${ratio ? `<p class="note">Contrast ${ratio.toFixed(1)}, ${ratio >= 4.5 ? "easy to read" : ratio >= 3 ? "for large text only" : "hard to read"}</p>` : ""}
  </div>`
}

/** What opens at a row, over the panel, so that it hides nothing of the app. */
export function fly(id: string): { html: string; kind: string } {
  const [kind, key] = id.split(":") as [string, string]
  if (kind === "color" || kind === "own") return { html: colorFly(), kind: kind === "own" ? "picker over" : "picker" }
  if (kind === "menu") {
    const other = state.saved.side === "left" ? "right" : "left"
    return { html: `<div class="list" tabindex="-1"><button data-do="mode"><span class="name">Switch to ${mode() === "dark" ? "light" : "dark"}</span></button><button data-do="side"><span class="name">Move to the ${other}</span></button><button data-do="hide"><span class="name">Hide until reload</span></button></div>
      <form class="paste" data-paste><input type="text" name="code" placeholder="Preset code…" aria-label="Preset code or link from ui.shadcn.com/create" spellcheck="false" autocomplete="off"><button>Load</button></form>
      ${state.notice && !state.using ? `<p class="note" role="status">${text(state.notice)}</p>` : ""}`, kind: "menu" }
  }
  return { html: choiceFly(key as Choice), kind: key === "style" ? "choices styles" : "choices" }
}

// --- taking it along ---------------------------------------------------------

/** With nothing chosen it is the style of the app that a code would have to carry. */
const wholeLook = () => ({ ...state.saved.look, style: state.saved.look.style ?? state.own.style })
/** Without its style or theme a code would give another look altogether. */
export function hasCode() {
  const { style, theme } = wholeLook()
  return style !== "new-york" && !otherLook(style) && !others.themes.some(({ name }) => name === theme) && !isMade(theme)
}

export function use() {
  const { server, plan, copied, notice } = state
  const look = wholeLook()
  const code = toCode(look, state.own)
  const beyond = beyondCode(look)
  const line = (title: string, value: string, act: string) =>
    `<div class="copy"><span class="name">${title}</span><code title="${text(value)}">${text(value)}</code><button data-copy="${act}">${copied === act ? `${icon("check")}Copied` : "Copy"}</button></div>`
  const files = (all: string[]) => `<ul>${all.map((file) => `<li>${text(file)}</li>`).join("")}</ul>`
  const { applied } = server
  const known = server.files.filter((file) => !file.installed || file.missing).map((file) => file.name)
  const written = applied
    ? `<div class="group"><h2>Written before</h2><div class="record"><span class="name strong">${text(applied.title)}</span><p class="note">${countFiles(applied.files)}, ${text(new Date(applied.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }))}</p><button class="wide" data-do="undo-apply">Take it back</button></div></div>`
    : ""
  const planned = plan
    ? `<h2>${plan.files.length ? `${countFiles(plan.files.length)} will change` : "Nothing to change"}</h2>${files(plan.files)}${plan.kept.length ? `<h2>Not changed, or only in part</h2>${files(plan.kept)}` : ""}${look.iconLibrary ? `<p class="note">Icons are not written, as they need another package. Use the shadcn command for them.</p>` : ""}`
    : server.writable === false
      ? `<h2>Write to files</h2><p class="note">In your own project, this look is written into your components and CSS, and can be taken back. This page has no files, so here you can only copy it.</p>`
      : `<h2>Write to files</h2><p class="note">Only classes in your components and variables in your CSS change. What you changed yourself stays, and it can be taken back later, even after more edits.</p>`
  return `
    ${notice ? `<p class="said" role="status">${text(notice)}</p>` : ""}
    <div class="group">${planned}${known.length && state.server.preview.style ? `<p class="note">Not fully switched: ${text(known.join(", "))}.</p>` : ""}</div>
    ${written}
    <div class="group"><h2>Copy</h2>
      ${hasCode() ? line("Code", code, "code") + line("Command", `npx shadcn@latest apply --preset ${code}`, "command") : ""}
      <div class="copy"><span class="name">CSS</span><span class="value" >${touched() ? "All changed variables" : "Nothing changed yet"}</span><button data-copy="css" ${touched() ? "" : "disabled"}>${copied === "css" ? `${icon("check")}Copied` : "Copy"}</button></div>
      <p class="note">${beyond.length ? `A preset code cannot include ${text(beyond.join(", "))}.` : "The command reinstalls your components: changes you made in them are lost."}</p>
    </div>`
}
