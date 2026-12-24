/** The three places to choose in, kept apart: shadcn's own, others', and your hand on top of either. */
import { contrast, read, write, type Oklch } from "./color.ts"
import { mode, variable } from "./dress.ts"
import { picture } from "./link.ts"
import {
  BASE_COLORS, beyondCode, broughtBy, edits, fontOf, fonts, ICONS, MENUS, otherLook, others, RADII, shownRadius, styles, styleTitle, themeOf, themes, themeTitle, toCode,
  type Choice, type Shadow,
} from "./look.ts"
import { state, touched, type Part } from "./state.ts"
import { dot, icon, segments, slider, text } from "./ui.ts"

// --- shadcn's own ------------------------------------------------------------

const TITLES: Record<Choice, string> = {
  style: "Style", baseColor: "Base color", theme: "Theme", chartColor: "Chart color", font: "Font", fontHeading: "Heading font",
  iconLibrary: "Icons", radius: "Radius", menuColor: "Menu", menuAccent: "Menu accent",
}
const ROWS: Choice[][] = [["style"], ["baseColor", "theme", "chartColor"], ["font", "fontHeading"], ["iconLibrary", "radius"], ["menuColor", "menuAccent"]]

type Option = { value: string | null; title: string; glyph?: string; off?: boolean; family?: string }

const capital = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const corner = (value: string) => `<i class="corner" style="border-top-left-radius:calc(${value} * .8)"></i>`
const letters = (family: string) => `<i class="aa" style="font-family:${text(family)}">Aa</i>`

function titleOf(key: Choice, value: string): string {
  if (key === "style") return styleTitle(value)
  if (key === "baseColor" || key === "theme" || key === "chartColor") return themeTitle(value)
  if (key === "font" || key === "fontHeading") return value === "inherit" ? "Same as text" : (fontOf(value)?.title ?? value)
  if (key === "radius") return value === "default" ? "Default" : (RADII.find((item) => item.name === value)?.title ?? value)
  if (key === "menuColor") return MENUS.find((item) => item.name === value)?.title ?? value
  return capital(value)
}

const chosen = (key: Choice) => (key === "radius" ? shownRadius(state.saved.look) : state.saved.look[key])
const isFlat = () => ["lyra", "sera"].includes(state.saved.look.style ?? "")

/** What stands at the end of a row: how things are on the page now, chosen or not. */
function glyphOf(key: Choice) {
  if (key === "baseColor") return dot("var(--muted-foreground)")
  if (key === "theme") return dot("var(--primary)")
  if (key === "chartColor") return dot("var(--chart-2, var(--primary))")
  if (key === "font") return letters(getComputedStyle(document.body).fontFamily)
  if (key === "fontHeading") return letters(variable("font-heading") || getComputedStyle(document.body).fontFamily)
  if (key === "radius") return corner("var(--radius)")
  return ""
}

function row(key: Choice) {
  const value = chosen(key)
  const own = state.own[key]
  const locked = state.saved.locks.includes(key)
  const from = broughtBy(state.saved.look, key)
  const shown = value !== null ? titleOf(key, value) : (from ?? (own ? titleOf(key, own) : "Yours"))
  const id = `choice:${key}`
  return `<div class="row">
    <button class="open" data-fly="${id}" aria-expanded="${state.fly === id}" title="${from ? `Comes with ${text(from)}` : value === null ? "Your app's own" : ""}">
      <span class="name">${TITLES[key]}</span><span class="value" ${value === null ? "data-own" : ""}>${text(shown)}</span><span class="glyph">${glyphOf(key)}</span>
    </button>
    <button class="lock" data-lock="${key}" aria-pressed="${locked}" title="${locked ? "Shuffle may change it again" : "Keep it when shuffling"}" aria-label="Lock ${TITLES[key].toLowerCase()}">${icon(locked ? "locked" : "unlocked")}</button>
  </div>`
}

export const official = () => `
  ${ROWS.map((group) => `<div class="group">${group.map(row).join("")}</div>`).join("")}
  <div class="group last">
    <button class="wide" data-do="shuffle">${icon("shuffle")}Shuffle</button>
    <form class="paste" data-paste><input type="text" name="code" placeholder="Paste a preset code or address" aria-label="Preset code or address of create" spellcheck="false" autocomplete="off"><button>Show</button></form>
    ${state.notice ? `<p class="note" role="status">${text(state.notice)}</p>` : ""}
  </div>`

function options(key: Choice): Option[] {
  const now = mode()
  const { look } = state.saved
  const base = look.baseColor ?? state.server.app.baseColor ?? "neutral"
  const coloured = themes.filter((theme) => theme.name === base || !BASE_COLORS.includes(theme.name))
  const byColor = (list: typeof themes, name: string) => list.map((theme) => ({ value: theme.name, title: theme.title, glyph: dot(theme[now][name]!) }))
  const inFont = (list: typeof fonts) => list.map((font) => ({ value: font.name, title: font.title, family: `"sdt ${font.title}", system-ui` }))
  switch (key) {
    case "style": return styles.map((value) => ({ value, title: styleTitle(value) }))
    case "baseColor": return byColor(BASE_COLORS.map((name) => themeOf(name)!), "muted-foreground")
    case "theme": return byColor(coloured, "primary")
    case "chartColor": return byColor(coloured, "chart-2")
    case "font": return inFont(fonts)
    case "fontHeading": return [{ value: "inherit", title: "Same as text" }, ...inFont(fonts)]
    case "iconLibrary": return ICONS.map((value) => ({ value, title: capital(value) }))
    case "radius": return RADII.map((item) => ({ value: item.name, title: item.title, glyph: corner(item.value), off: isFlat() || (look.style === "rhea" && item.name === "large") }))
    case "menuColor": return MENUS.map((item) => ({ value: item.name, title: item.title }))
    case "menuAccent": return [{ value: "subtle", title: "Subtle" }, { value: "bold", title: "Bold" }]
  }
}

const list = (attribute: string, all: Option[], now: string | null) =>
  `<div class="list">${all
    .map(
      ({ value, title, glyph = "", off, family }) =>
        `<button ${attribute} data-value="${value ?? ""}" aria-pressed="${value === now}" ${off ? "disabled" : ""}>${glyph && `<span class="glyph">${glyph}</span>`}<span class="name" ${family ? `style="font-family:${text(family)}"` : ""}>${text(title)}</span>${value === now ? icon("check") : ""}</button>`
    )
    .join("")}</div>`

function choiceFly(key: Choice) {
  const own = state.own[key]
  const now = chosen(key)
  const from = broughtBy(state.saved.look, key)
  const mine: Option = { value: null, title: from ? `As ${from} has it` : key === "chartColor" ? "Same as theme" : own ? `Yours, ${titleOf(key, own)}` : "Yours" }
  if (key === "style") {
    return `${list('data-set="style"', [mine], now)}<div class="cards">${options(key).map(({ value, title }) => card(value!, title, value === now, `data-set="style" data-value="${value}"`)).join("")}</div>`
  }
  return `${isFlat() && key === "radius" ? `<p class="note">${styleTitle(state.saved.look.style!)} has no round corners.</p>` : ""}${list(`data-set="${key}"`, [{ ...mine, off: isFlat() && key === "radius" }, ...options(key)], now)}`
}

// --- by others ---------------------------------------------------------------

const card = (style: string, title: string, on: boolean, act: string, more = "") =>
  `<div class="card"><button ${act} aria-pressed="${on}"><img src="${picture(style, mode())}" width="280" height="168" alt="" draggable="false"><span class="name">${text(title)}</span></button>${more}</div>`

export function community() {
  const { look, shelf } = state.saved
  const now = mode()
  const styleCards = () =>
    others.looks
      .map((one) => {
        const oneMode = Object.keys(one.light).length > 0 && !Object.keys(one.dark).length
        const source = `<a class="source" href="https://github.com/${text(one.repo)}" target="_blank" rel="noreferrer" title="${text(one.repo)} on GitHub, ${text(one.license)}" aria-label="${text(one.title)} on GitHub">${icon("out")}</a>`
        return card(one.name, one.title, look.style === one.name, `data-other="style" data-value="${one.name}" ${oneMode ? 'title="It has light colors only"' : ""}`, source)
      })
      .join("")
  const themeTiles = () =>
    others.themes
      .map((theme) => {
        const { light } = theme
        const colors = { ...light, ...theme[now] }
        const radius = `min(${light.radius ?? "8px"}, 14px)`
        return `<button class="tile" data-other="theme" data-value="${theme.name}" aria-pressed="${look.theme === theme.name}" title="${text(theme.title)}" style="background:${text(colors.background!)};color:${text(colors.foreground!)};border-radius:${text(radius)};--line:${text(colors.border!)}"><span class="name">${text(theme.title)}</span><span class="stripes">${["primary", "secondary", "accent", "muted"].map((name) => `<i style="background:${text(colors[name]!)}"></i>`).join("")}</span></button>`
      })
      .join("")
  return `<div class="sub">${segments("shelf", [["styles", `Styles <small>${others.looks.length}</small>`], ["themes", `Themes <small>${others.themes.length}</small>`]], shelf, "What by others")}</div>
    ${shelf === "styles" ? `<div class="cards" data-key="styles">${styleCards()}</div>` : `<div class="tiles" data-key="themes">${themeTiles()}</div><p class="note">By <a href="https://tweakcn.com" target="_blank" rel="noreferrer">tweakcn</a>, Apache-2.0. They go on any style.</p>`}`
}

// --- your hand ---------------------------------------------------------------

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
export const colour = (name: string) => {
  const { color } = state
  const value = read(`var(--${name})`, document.body) ?? BLACK
  // A grey says nothing of its hue, but the hand had one.
  return color?.name === name && write(color.value) === write({ ...value, h: value.c ? value.h : color.value.h }) ? color.value : value
}
const ratioOf = (back: string, front: string) => contrast(colour(front), colour(back), colour("background"))
const isSet = (name: string) => name in state.saved.look.tokens[mode()]
const back = (keys: string, on: boolean) => `<button class="tool small" data-back="${keys}" ${on ? "" : "hidden"} title="Back to before" aria-label="Back to before">${icon("undo")}</button>`

export function custom() {
  const { part, look } = state.saved
  const parts: Record<Part, () => string> = { colors: colorsPart, type: typePart, shape: shapePart }
  const count = edits(look.tokens)
  return `<div class="sub">${segments("part", [["colors", "Colors"], ["type", "Type"], ["shape", "Shape"]], part, "What to customize")}</div>
    <div data-key="${part}">${parts[part]()}</div>
    ${count ? `<div class="group last"><button class="wide" data-do="clear">Clear ${count === 1 ? "your edit" : `all ${count} edits`}</button></div>` : ""}`
}

function colorsPart() {
  return GROUPS.map(([title, pairs]) => {
    const rows = pairs
      .filter(([, ground]) => variable(ground))
      .map(([name, ground, front]) => {
        const id = `color:${ground}`
        const both = front && variable(front) ? front : undefined
        const ratio = both ? ratioOf(ground, both) : null
        const keys = [ground, both].filter((key) => key !== undefined)
        const chip = `<span class="chip" style="background:var(--${ground});${both ? `color:var(--${both})` : ""}">${both ? "Aa" : ""}</span>`
        return `<div class="row"><button class="open" data-fly="${id}" aria-expanded="${state.fly === id}">${chip}<span class="name strong">${name}</span>${ratio ? `<span class="ratio" ${ratio < 4.5 ? "data-low" : ""} title="Contrast of the text; 4.5 or more is easy to read">${ratio.toFixed(1)}</span>` : ""}</button>${back(keys.join(), keys.some(isSet))}</div>`
      })
    return rows.length ? `<div class="group"><h2>${title}</h2>${rows.join("")}</div>` : ""
  }).join("")
}

function typePart() {
  const { tokens, font, fontHeading } = state.saved.look
  const line = (key: "font" | "fontHeading", title: string) => {
    const id = `type:${key}`
    const value = tokens[key]
    const now = value ?? (key === "font" ? (font ?? state.own.font) : (fontHeading ?? "inherit"))
    const family = getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "")
    return `<div class="row"><button class="open" data-fly="${id}" aria-expanded="${state.fly === id}"><span class="name">${title}</span><span class="value" ${value === null ? "data-own" : ""}>${text(value === null && key === "font" ? family : now ? titleOf(key, now) : family)}</span><span class="glyph">${glyphOf(key)}</span></button>${back(key, value !== null)}</div>`
  }
  return `<div class="group">${line("font", "Text")}${line("fontHeading", "Headings")}</div>
    <div class="group">${slider("tracking", "Letter spacing", tokens.tracking ?? 0, [-0.05, 0.1, 0.005], "em", back("tracking", tokens.tracking !== null))}</div>`
}

export const SHADOW: Shadow = { strength: 1, distance: 1, blur: 1, color: "oklch(0 0 0)" }

function shapePart() {
  const { tokens } = state.saved.look
  const rem = (name: string, otherwise: number) => Number.parseFloat(variable(name)) || otherwise
  const shade = tokens.shadow ?? SHADOW
  return `<div class="group">
      ${slider("radius", "Radius", tokens.radius ?? rem("radius", 0), [0, 2, 0.025], "rem", back("radius", tokens.radius !== null))}
      ${slider("spacing", "Spacing", tokens.spacing ?? rem("spacing", 0.25), [0.15, 0.35, 0.005], "rem", back("spacing", tokens.spacing !== null))}
    </div>
    <div class="group"><div class="titled"><h2>Shadow</h2>${back("shadow", tokens.shadow !== null)}</div>
      ${slider("strength", "Strength", shade.strength, [0, 5, 0.1], "×")}
      ${slider("distance", "Distance", shade.distance, [0, 4, 0.1], "×")}
      ${slider("blur", "Blur", shade.blur, [0, 4, 0.1], "×")}
      ${slider("tint", "Hue", (read(shade.color, document.body) ?? BLACK).h, [0, 360, 1], "°")}
    </div>`
}

/** The colour being edited, of the pair whose list stands open. */
export function editing() {
  if (!state.fly?.startsWith("color:")) return null
  const ground = state.fly.slice(6)
  const front = PAIRS.find(([, name]) => name === ground)?.[2]
  const both = front && variable(front) ? front : undefined
  return { ground, front: both, name: state.face === "front" && both ? both : ground }
}
/** As far as the field goes to the right: the most colour a screen of today shows. */
export const MOST = 0.32

function colorFly() {
  const { ground, front, name } = editing()!
  const value = colour(name)
  const ratio = front ? ratioOf(ground, front) : null
  const said = ratio && `Contrast ${ratio.toFixed(1)}${ratio >= 4.5 ? ", easy to read" : ratio >= 3 ? ", for large text only" : ", hard to read"}`
  return `<div class="picker">
    ${front ? segments("face", [["back", "Background"], ["front", "Text"]], state.face, "Which of the two") : ""}
    <div class="field" data-field tabindex="0" role="group" aria-label="Lightness and color, with the arrow keys"><canvas width="80" height="50"></canvas><i style="left:${(Math.min(value.c / MOST, 1) * 100).toFixed(1)}%;top:${((1 - value.l) * 100).toFixed(1)}%;background:${write({ ...value, a: 1 })}"></i></div>
    <div class="hue">${slider("h", "Hue", value.h, [0, 360, 1], "°")}</div>
    <div class="alpha" style="--now:${write({ ...value, a: 1 })}">${slider("a", "Opacity", value.a * 100, [0, 100, 1], "%")}</div>
    <div class="paste"><input type="text" data-text-of="${name}" value="${write(value)}" aria-label="${name}" spellcheck="false" autocomplete="off">${"EyeDropper" in window ? `<button data-do="pipette" title="Pick from the screen" aria-label="Pick from the screen">${icon("pipette")}</button>` : ""}</div>
    <p class="note"><code>--${name}</code>${said ? `<br>${said}` : ""}</p>
  </div>`
}

/** What stands beside the panel. */
export function fly(id: string): { html: string; wide: "list" | "cards" | "picker" } {
  const [kind, key] = id.split(":") as [string, string]
  if (kind === "color") return { html: colorFly(), wide: "picker" }
  if (kind === "type") {
    const all = options(key as Choice)
    return { html: list(`data-type="${key}"`, [{ value: null, title: "As the look has it" }, ...all], state.saved.look.tokens[key as "font"]), wide: "list" }
  }
  if (kind === "menu") {
    const other = state.saved.side === "left" ? "right" : "left"
    return { html: `<div class="list"><button data-do="side"><span class="name">Move to the ${other}</span></button><button data-do="hide"><span class="name">Hide until reload</span></button></div>`, wide: "list" }
  }
  return { html: choiceFly(key as Choice), wide: key === "style" ? "cards" : "list" }
}

// --- taking it along ---------------------------------------------------------

export function use() {
  const { server, plan, copied, notice } = state
  const { look } = state.saved
  const code = toCode(look, state.own)
  const beyond = beyondCode(look)
  // Without its style or theme a code would give another look altogether.
  const told = look.style !== "new-york" && !otherLook(look.style) && !others.themes.some((theme) => theme.name === look.theme)
  const line = (title: string, value: string, act: string) =>
    `<div class="copy"><span class="name">${title}</span><code title="${text(value)}">${text(value)}</code><button data-copy="${act}">${copied === act ? "Copied" : "Copy"}</button></div>`
  const files = (all: string[]) => `<ul>${all.map((file) => `<li>${text(file)}</li>`).join("")}</ul>`
  const { applied } = server
  const known = server.files.filter((file) => !file.installed || file.missing).map((file) => file.name)
  const written = applied
    ? `<div class="group"><h2>Written before</h2><div class="record"><span class="name strong">${text(applied.title)}</span><p class="note">${applied.files} files, ${text(new Date(applied.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }))}</p><button class="wide" data-do="undo-apply">Take it back</button></div></div>`
    : ""
  const planned = plan
    ? `<h2>${plan.files.length ? `${plan.files.length} files will change` : "Nothing to change"}</h2>${files(plan.files)}${plan.kept.length ? `<h2>Left as they are, wholly or in part</h2>${files(plan.kept)}` : ""}${look.iconLibrary ? `<p class="note">Icons are not written: they need a package, so take the shadcn command for them.</p>` : ""}`
    : `<h2>Write to files</h2><p class="note">Only classes in your components and variables in your CSS change. What you changed yourself stays, and it can be taken back later, even after more edits.</p>`
  return `
    ${notice ? `<p class="said" role="status">${text(notice)}</p>` : ""}
    <div class="group">${planned}${known.length && state.server.preview.style ? `<p class="note">Not fully switched: ${text(known.join(", "))}.</p>` : ""}</div>
    ${written}
    <div class="group"><h2>Copy</h2>
      ${told ? line("Code", code, "code") + line("Command", `npx shadcn@latest apply --preset ${code}`, "command") : ""}
      <div class="copy"><span class="name">CSS</span><span class="value" data-own>${touched() ? "Every variable of it" : "Nothing changed yet"}</span><button data-copy="css" ${touched() ? "" : "disabled"}>${copied === "css" ? "Copied" : "Copy"}</button></div>
      <p class="note">${beyond.length ? `A code of create cannot carry ${text(beyond.join(", "))}.` : "The command installs the components anew, so changes you made in them are lost."}</p>
    </div>`
}
