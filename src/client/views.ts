/** Two steps: a template to start from, shadcn's own or by others, and then the details of it. */
import { contrast, read, write, type Oklch } from "./color.ts"
import { mode, variable } from "./dress.ts"
import { picture } from "./link.ts"
import {
  BASE_COLORS, beyondCode, broughtBy, edits, fontOf, fonts, ICONS, keyOf, MENUS, nameOf, otherLook, others, otherTheme, RADII, shownRadius, styles, styleTitle, themeOf, themes, themeTitle, toCode,
  type Choice, type Shadow,
} from "./look.ts"
import { state, touched, type Part } from "./state.ts"
import { dot, icon, segments, slider, text, tool } from "./ui.ts"

// --- the template ------------------------------------------------------------

const card = (style: string, title: string, on: boolean, note = "", more = "") =>
  `<div class="card"><button data-style="${style}" aria-pressed="${on}" ${note ? `title="${note}"` : ""}><img src="${picture(style, mode())}" width="280" height="168" alt="" draggable="false"><span class="name">${text(title)}</span></button>${more}${changesOf(style)}</div>`
/** How many changes of yours a template has kept. */
function changesOf(style: string) {
  const { drafts, look } = state.saved
  const draft = drafts[keyOf({ ...look, style: style === state.own.style ? null : style })]
  const count = draft ? edits(draft) : 0
  return count ? `<small class="count" title="${count === 1 ? "Your change" : `Your ${count} changes`} in it">${count}</small>` : ""
}

function officialShelf() {
  const now = state.saved.look.style ?? state.own.style
  return `<div class="cards" data-key="official">${styles
    .map((style) => card(style, styleTitle(style), style === now, "", style === state.own.style ? '<small class="mark">In your app</small>' : ""))
    .join("")}</div>
    <div class="group last">
      <form class="paste" data-paste><input type="text" name="code" placeholder="Paste a preset code or address" aria-label="Preset code or address of create" spellcheck="false" autocomplete="off"><button>Show</button></form>
      ${state.notice ? `<p class="note" role="status">${text(state.notice)}</p>` : ""}
    </div>`
}

const communityShelf = () =>
  `<div class="cards" data-key="community">${others.looks
    .map((one) => {
      const oneMode = Object.keys(one.light).length > 0 && !Object.keys(one.dark).length
      const source = `<a class="source" href="https://github.com/${text(one.repo)}" target="_blank" rel="noreferrer" title="${text(one.repo)} on GitHub, ${text(one.license)}" aria-label="${text(one.title)} on GitHub">${icon("out")}</a>`
      return card(one.name, one.title, state.saved.look.style === one.name, oneMode ? "It has light colors only" : "", source)
    })
    .join("")}</div>`

const themesShelf = () =>
  `<div class="tiles" data-key="themes">${others.themes
    .map((theme) => {
      const { light } = theme
      const colors = { ...light, ...theme[mode()] }
      const radius = `min(${light.radius ?? "8px"}, 14px)`
      return `<button class="tile" data-theme="${theme.name}" aria-pressed="${state.saved.look.theme === theme.name}" title="${text(theme.title)}" style="background:${text(colors.background!)};color:${text(colors.foreground!)};border-radius:${text(radius)};--line:${text(colors.border!)}"><span class="name">${text(theme.title)}</span><span class="stripes">${["primary", "secondary", "accent", "muted"].map((name) => `<i style="background:${text(colors[name]!)}"></i>`).join("")}</span></button>`
    })
    .join("")}</div><p class="note">By <a href="https://tweakcn.com" target="_blank" rel="noreferrer">tweakcn</a>, Apache-2.0. Colors and fonts that go on any style; press again to take one off.</p>`

const clear = (count: number) => `<button class="text" data-do="clear" title="Back to the template as it comes">Clear ${count}</button>`

export function templates() {
  const { shelf } = state.saved
  const shelves = { official: officialShelf, community: communityShelf, themes: themesShelf }
  return `<div class="sub">${segments("shelf", [["official", "Official"], ["community", "Community"], ["themes", "Themes"]], shelf, "Templates by whom")}</div>
    ${shelves[shelf]()}`
}

// --- its details -------------------------------------------------------------

const TITLES: Record<Exclude<Choice, "style">, string> = {
  baseColor: "Base color", theme: "Theme", chartColor: "Chart color", font: "Font", fontHeading: "Heading font",
  iconLibrary: "Icons", radius: "Radius", menuColor: "Menu", menuAccent: "Menu accent",
}
type Detail = keyof typeof TITLES
type Option = { value: string | null; title: string; glyph?: string; family?: string }

const capital = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const letters = (family: string) => `<i class="aa" style="font-family:${text(family)}">Aa</i>`

function titleOf(key: Detail, value: string): string {
  if (key === "baseColor" || key === "theme" || key === "chartColor") return themeTitle(value)
  if (key === "font" || key === "fontHeading") return value === "inherit" ? "Same as text" : (fontOf(value)?.title ?? value)
  if (key === "menuColor") return MENUS.find((item) => item.name === value)?.title ?? value
  return capital(value)
}

/** What stands at the end of a row: how things are on the page now, chosen or not. */
function glyphOf(key: Detail) {
  if (key === "baseColor") return dot("var(--muted-foreground)")
  if (key === "theme") return dot("var(--primary)")
  if (key === "chartColor") return dot("var(--chart-2, var(--primary))")
  if (key === "font") return letters(getComputedStyle(document.body).fontFamily)
  if (key === "fontHeading") return letters(variable("font-heading") || getComputedStyle(document.body).fontFamily)
  return ""
}

/** What a detail is when nothing is changed in it. */
function asItComes(key: Detail) {
  const { look } = state.saved
  const from = broughtBy({ ...look, [key]: null, theme: key === "theme" && !otherTheme(look.theme) ? null : look.theme }, key)
  const own = state.own[key]
  if (from) return from
  if (key === "chartColor") return "Same as theme"
  if (own) return titleOf(key, own)
  return key.startsWith("font") ? getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "") : "As in your app"
}

const isChanged = (key: Detail) => state.saved.look[key] !== null && !(key === "theme" && otherTheme(state.saved.look.theme))
const back = (keys: string, on: boolean) => (on ? `<button class="mini back" data-back="${keys}" title="Back to the template's" aria-label="Back to the template's">${icon("undo")}</button>` : "")
const lock = (key: Detail) => {
  const on = state.saved.locks.includes(key)
  return `<button class="mini lock" data-lock="${key}" aria-pressed="${on}" title="${on ? "Shuffle may change it again" : "Keep it when shuffling"}" aria-label="Lock ${TITLES[key].toLowerCase()}">${icon(on ? "locked" : "unlocked")}</button>`
}

/** The whole row opens; the few buttons on it lie above that. */
const line = (id: string, label: string, changes: boolean, inside: string) =>
  `<div class="row" ${changes ? "data-changed" : ""}><button class="open" data-fly="${id}" aria-expanded="${state.fly === id}" aria-label="${text(label)}"></button>${inside}</div>`

function row(key: Detail) {
  const on = isChanged(key)
  const shown = on ? titleOf(key, state.saved.look[key]!) : asItComes(key)
  const glyph = glyphOf(key)
  return line(`choice:${key}`, `${TITLES[key]}: ${shown}`, on, `<span class="name">${TITLES[key]}</span>${lock(key)}<span class="value">${text(shown)}</span>${glyph || on ? `<span class="end">${glyph}${back(key, on)}</span>` : ""}`)
}
const group = (rows: string, title = "") => `<div class="group">${title && `<h2>${title}</h2>`}${rows}</div>`

export function custom() {
  const { part, look } = state.saved
  const parts: Record<Part, () => string> = { colors: colorsPart, type: typePart, shape: shapePart }
  const count = edits(look)
  const { left } = state.saved
  const bring = left && edits(left) && keyOf(left) !== keyOf(look) ? `<button class="text" data-do="bring" title="What you changed in ${text(nameOf(left, state.own.style))}, here too">Bring ${edits(left)} from ${text(styleTitle(left.style ?? state.own.style ?? "your app"))}</button>` : ""
  return `<div class="sub">${segments("part", [["colors", "Colors"], ["type", "Type"], ["shape", "Shape"]], part, "What to customize")}
      <div class="line"><span>Based on <button class="text strong" data-do="template" title="Choose another template">${text(nameOf(look, state.own.style))}</button></span>${count ? clear(count) : bring}${tool("shuffle", "Shuffle the details")}</div></div>
    <div data-key="${part}">${parts[part]()}</div>`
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
export const colour = (name: string) => {
  const { color } = state
  const value = read(`var(--${name})`, document.body) ?? BLACK
  // A grey says nothing of its hue, but the hand had one.
  return color?.name === name && write(color.value) === write({ ...value, h: value.c ? value.h : color.value.h }) ? color.value : value
}
const ratioOf = (back: string, front: string) => contrast(colour(front), colour(back), colour("background"))
const isSet = (name: string) => name in state.saved.look.tokens[mode()]

function colorsPart() {
  const single = GROUPS.map(([title, pairs]) => {
    const rows = pairs
      .filter(([, ground]) => variable(ground))
      .map(([name, ground, front]) => {
        const both = front && variable(front) ? front : undefined
        const ratio = both ? ratioOf(ground, both) : null
        const keys = [ground, both].filter((key) => key !== undefined)
        const on = keys.some(isSet)
        const chip = `<span class="chip" style="background:var(--${ground});${both ? `color:var(--${both})` : ""}">${both ? "Aa" : ""}</span>`
        return line(`color:${ground}`, name, on, `${chip}<span class="name">${name}</span><span class="value"></span><span class="end">${ratio ? `<span class="ratio" ${ratio < 4.5 ? "data-low" : ""} title="Contrast of the text; 4.5 or more is easy to read">${ratio.toFixed(1)}</span>` : ""}${back(keys.join(), on)}</span>`)
      })
    return rows.length ? group(rows.join(""), title) : ""
  }).join("")
  return group(row("baseColor") + row("theme") + row("chartColor")) + group(row("menuColor") + row("menuAccent")) + single
}

function typePart() {
  const { tracking } = state.saved.look.tokens
  return group(row("font") + row("fontHeading")) + group(slider("tracking", "Letter spacing", tracking ?? 0, [-0.05, 0.1, 0.005], { unit: "em", back: back("tracking", tracking !== null) }))
}

export const SHADOW: Shadow = { strength: 1, distance: 1, blur: 1, color: "oklch(0 0 0)" }

function shapePart() {
  const { look } = state.saved
  const { tokens } = look
  const rem = (name: string, otherwise: number) => Number.parseFloat(variable(name)) || otherwise
  const shade = tokens.shadow ?? SHADOW
  const flat = ["lyra", "sera"].includes(look.style ?? state.own.style ?? "")
  const size = tokens.radius ?? (look.radius ? Number.parseFloat(RADII.find((item) => item.name === shownRadius(look))!.value) : rem("radius", 0))
  return `${group(row("iconLibrary"))}
    ${group(
      slider("radius", "Radius", flat ? 0 : size, [0, 2, 0.025], { unit: "rem", lock: lock("radius"), back: back("radius", look.radius !== null || tokens.radius !== null), off: flat }) +
        (flat ? `<p class="note">${styleTitle(look.style ?? state.own.style!)} has no round corners.</p>` : "") +
        slider("spacing", "Spacing", tokens.spacing ?? rem("spacing", 0.25), [0.15, 0.35, 0.005], { unit: "rem", back: back("spacing", tokens.spacing !== null) })
    )}
    <div class="group"><div class="titled"><h2>Shadow</h2>${back("shadow", tokens.shadow !== null)}</div>
      ${slider("strength", "Strength", shade.strength, [0, 5, 0.1], { unit: "×" })}
      ${slider("distance", "Distance", shade.distance, [0, 4, 0.1], { unit: "×" })}
      ${slider("blur", "Blur", shade.blur, [0, 4, 0.1], { unit: "×" })}
      ${slider("tint", "Hue", (read(shade.color, document.body) ?? BLACK).h, [0, 360, 1], { unit: "°" })}
    </div>`
}

// --- what opens at a row -----------------------------------------------------

function options(key: Detail): Option[] {
  const now = mode()
  const base = state.saved.look.baseColor ?? state.server.app.baseColor ?? "neutral"
  const coloured = themes.filter((theme) => theme.name === base || !BASE_COLORS.includes(theme.name))
  const byColor = (list: typeof themes, name: string) => list.map((theme) => ({ value: theme.name, title: theme.title, glyph: dot(theme[now][name]!) }))
  const inFont = fonts.map((font) => ({ value: font.name, title: font.title, family: `"sdt ${font.title}", system-ui` }))
  switch (key) {
    case "baseColor": return byColor(BASE_COLORS.map((name) => themeOf(name)!), "muted-foreground")
    case "theme": return byColor(coloured, "primary")
    case "chartColor": return byColor(coloured, "chart-2")
    case "font": return inFont
    case "fontHeading": return [{ value: "inherit", title: "Same as text" }, ...inFont]
    case "iconLibrary": return ICONS.map((value) => ({ value, title: capital(value) }))
    case "radius": return []
    case "menuColor": return MENUS.map((item) => ({ value: item.name, title: item.title }))
    case "menuAccent": return [{ value: "subtle", title: "Subtle" }, { value: "bold", title: "Bold" }]
  }
}

function choiceFly(key: Detail) {
  const now = isChanged(key) ? state.saved.look[key] : null
  const all = options(key)
  if (key === "theme" || key === "chartColor") {
    const name = now ? titleOf(key, now) : asItComes(key)
    return `<div class="swatches">${all.map(({ value, title, glyph }) => `<button data-choice="${key}" data-value="${value}" data-title="${text(title)}" aria-label="${text(title)}" aria-pressed="${value === now}">${glyph}</button>`).join("")}</div>
      <div class="said-of"><span data-said="${text(name)}">${text(name)}</span></div>`
  }
  // What it is without a change is marked among the options, and goes back to no change.
  const own = broughtBy({ ...state.saved.look, [key]: null }, key) ? null : state.own[key]
  const mine: Option[] = all.some(({ value }) => value === own) ? [] : [{ value: null, title: asItComes(key) }]
  return `<div class="list">${[...mine, ...all]
    .map(({ value, title, glyph = "", family }) => {
      const on = value === now || (now === null && value === own)
      return `<button data-choice="${key}" data-value="${value === own ? "" : (value ?? "")}" aria-pressed="${on}">${glyph && `<span class="glyph">${glyph}</span>`}<span class="name" ${family ? `style="font-family:${text(family)}"` : ""}>${text(title)}</span>${on ? icon("check") : ""}</button>`
    })
    .join("")}</div>`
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
  return `<div class="picker">
    ${front ? segments("face", [["back", "Background"], ["front", "Text"]], state.face, "Which of the two") : ""}
    <div class="field" data-field tabindex="0" role="group" aria-label="Lightness and color, with the arrow keys"><canvas width="80" height="44"></canvas><i style="left:${(Math.min(value.c / MOST, 1) * 100).toFixed(1)}%;top:${((1 - value.l) * 100).toFixed(1)}%;background:${write({ ...value, a: 1 })}"></i></div>
    <div class="hue" title="Hue">${slider("h", "Hue", value.h, [0, 360, 1])}</div>
    <div class="alpha" title="Opacity" style="--now:${write({ ...value, a: 1 })}">${slider("a", "Opacity", value.a * 100, [0, 100, 1])}</div>
    <div class="paste"><input type="text" data-text-of="${name}" value="${write(value)}" aria-label="${name}" title="--${name}" spellcheck="false" autocomplete="off">${"EyeDropper" in window ? `<button data-do="pipette" title="Pick from the screen" aria-label="Pick from the screen">${icon("pipette")}</button>` : ""}</div>
    ${ratio ? `<p class="note">Contrast ${ratio.toFixed(1)}, ${ratio >= 4.5 ? "easy to read" : ratio >= 3 ? "for large text only" : "hard to read"}</p>` : ""}
  </div>`
}

/** What opens at a row, over the panel, so that it hides nothing of the app. */
export function fly(id: string): { html: string; kind: string } {
  const [kind, key] = id.split(":") as [string, string]
  if (kind === "color") return { html: colorFly(), kind: "picker" }
  if (kind === "menu") {
    const other = state.saved.side === "left" ? "right" : "left"
    return { html: `<div class="list"><button data-do="side"><span class="name">Move to the ${other}</span></button><button data-do="hide"><span class="name">Hide until reload</span></button></div>`, kind: "choices" }
  }
  return { html: choiceFly(key as Detail), kind: "choices" }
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
      <div class="copy"><span class="name">CSS</span><span class="value" >${touched() ? "Every variable of it" : "Nothing changed yet"}</span><button data-copy="css" ${touched() ? "" : "disabled"}>${copied === "css" ? "Copied" : "Copy"}</button></div>
      <p class="note">${beyond.length ? `A code of create cannot carry ${text(beyond.join(", "))}.` : "The command installs the components anew, so changes you made in them are lost."}</p>
    </div>`
}
