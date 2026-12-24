/** The select of templates, shadcn's own and by others, and below it the settings of the one chosen. */
import { contrast, read, write, type Oklch } from "./color.ts"
import { mode, variable } from "./dress.ts"
import { picture } from "./link.ts"
import {
  BASE_COLORS, beyondCode, broughtBy, edits, fontOf, fonts, ICONS, MENUS, nameOf, otherLook, others, RADII, shownRadius, styles, styleTitle, themeOf, themes, themeTitle, toCode,
  type Choice, type Shadow,
} from "./look.ts"
import { state, touched } from "./state.ts"
import { dot, icon, segments, slider, text, tool } from "./ui.ts"

// --- the template ------------------------------------------------------------

/** The template chosen, as the select it is. */
export function combo() {
  const { look } = state.saved
  const style = look.style ?? state.own.style
  const from = state.waiting ? "Switching…" : look.style === null ? "In your app" : otherLook(look.style) ? "Community" : "Official"
  return `<button class="combo" data-fly="choice:style" aria-haspopup="listbox" aria-expanded="${state.fly === "choice:style"}" aria-label="Template">
    <span class="two"><strong>${text(style ? styleTitle(style) : "Your app")}</strong><small aria-live="polite" ${state.waiting ? "data-waiting" : ""}>${from}</small></span>${icon("select")}</button>`
}

// --- its settings ------------------------------------------------------------

const TITLES: Record<Exclude<Choice, "style">, string> = {
  baseColor: "Base color", theme: "Theme", chartColor: "Chart color", font: "Font", fontHeading: "Heading font",
  iconLibrary: "Icons", radius: "Radius", menuColor: "Menu", menuAccent: "Menu accent",
}
type Detail = keyof typeof TITLES
type Option = { value: string | null; title: string; sub?: string; before?: string; after?: string; family?: string }
type Group = { title?: string; options: Option[] }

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

/** What a setting is when nothing is changed in it. */
function asItComes(key: Detail) {
  const from = broughtBy({ ...state.saved.look, [key]: null }, key)
  const own = state.own[key]
  if (from) return from
  if (key === "chartColor") return "Same as theme"
  if (own) return titleOf(key, own)
  return key.startsWith("font") ? getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "") : "As in your app"
}

const isChanged = (key: Detail) => state.saved.look[key] !== null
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
const group = (rows: string) => `<div class="group">${rows}</div>`

/** Groups with much in them, for the few who go that far. */
const foldable = (name: string, title: string, inside: () => string) => {
  const open = state.saved.unfolded.includes(name)
  return `<div class="group"><button class="fold" data-unfold="${name}" aria-expanded="${open}">${title}${icon("fold")}</button>${open ? inside() : ""}</div>`
}

export function settings() {
  const { look, left } = state.saved
  const count = edits(look)
  const bring = left && left.style !== look.style ? `<button class="text" data-do="bring" title="What you changed in ${text(nameOf(left, state.own.style))}, here too">Bring ${edits(left)} from ${text(styleTitle(left.style ?? state.own.style ?? "your app"))}</button>` : ""
  const { tracking, spacing, shadow } = look.tokens
  const known = state.server.files.some((file) => file.installed)
  return `<div class="line"><span>${known ? (count ? `${count} change${count === 1 ? "" : "s"}` : "Settings") : "No shadcn/ui component here yet"}</span>${count ? `<button class="text" data-do="clear" title="Back to the template as it comes">Clear</button>` : bring}${tool("undo", "Undo", { off: !state.past.length })}${tool("redo", "Redo", { off: !state.future.length })}${tool("shuffle", "Shuffle the settings")}</div>
    ${group(row("baseColor") + row("theme") + row("chartColor"))}
    ${group(row("font") + row("fontHeading") + slider("tracking", "Letter spacing", tracking ?? 0, [-0.05, 0.1, 0.005], { unit: "em", back: back("tracking", tracking !== null) }))}
    ${group(row("iconLibrary") + radiusSlider() + slider("spacing", "Spacing", spacing ?? (Number.parseFloat(variable("spacing")) || 0.25), [0.15, 0.35, 0.005], { unit: "rem", back: back("spacing", spacing !== null) }))}
    ${group(row("menuColor") + row("menuAccent"))}
    ${foldable("shadow", `Shadow${shadow ? "<i></i>" : ""}`, shadowPart)}
    ${foldable("colors", `Every color${Object.keys(look.tokens[mode()]).length ? "<i></i>" : ""}`, colorsPart)}`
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
  return GROUPS.map(([title, pairs]) => {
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
    return rows.length ? `<h2>${title}</h2>${rows.join("")}` : ""
  }).join("")
}

export const SHADOW: Shadow = { strength: 1, distance: 1, blur: 1, color: "oklch(0 0 0)" }

function shadowPart() {
  const { shadow } = state.saved.look.tokens
  const shade = shadow ?? SHADOW
  return (
    slider("strength", "Strength", shade.strength, [0, 5, 0.1], { unit: "×", back: back("shadow", shadow !== null) }) +
    slider("distance", "Distance", shade.distance, [0, 4, 0.1], { unit: "×" }) +
    slider("blur", "Blur", shade.blur, [0, 4, 0.1], { unit: "×" }) +
    slider("tint", "Hue", (read(shade.color, document.body) ?? BLACK).h, [0, 360, 1], { unit: "°" })
  )
}

function radiusSlider() {
  const { look } = state.saved
  const style = look.style ?? state.own.style ?? ""
  const flat = ["lyra", "sera"].includes(style)
  const size = look.tokens.radius ?? (look.radius ? Number.parseFloat(RADII.find((item) => item.name === shownRadius(look))!.value) : Number.parseFloat(variable("radius")) || 0)
  return `<div ${flat ? `title="${styleTitle(style)} has no round corners"` : ""}>${slider("radius", "Radius", flat ? 0 : size, [0, 2, 0.025], { unit: "rem", lock: lock("radius"), back: back("radius", look.radius !== null || look.tokens.radius !== null), off: flat })}</div>`
}

// --- what opens at a row -----------------------------------------------------

const bands = (vars: Record<string, string>, names: string[]) => `<span class="bands">${names.map((name) => `<i style="background:${text(vars[name] ?? "none")}"></i>`).join("")}</span>`

function optionsOf(key: Choice): Group[] {
  const now = mode()
  const base = state.saved.look.baseColor ?? state.server.app.baseColor ?? "neutral"
  const coloured = themes.filter((theme) => theme.name === base || !BASE_COLORS.includes(theme.name))
  const ofShadcn = (names: string[]) => coloured.map((theme) => ({ value: theme.name, title: theme.title, after: bands(theme[now], names) }))
  const inFont = fonts.map((font) => ({ value: font.name, title: font.title, family: `"sdt ${font.title}", system-ui` }))
  switch (key) {
    case "style": {
      const inIt = (style: string) => `<img src="${picture(style, now)}" width="216" height="48" alt="" draggable="false">`
      return [
        { title: "Official", options: styles.map((value) => ({ value, title: styleTitle(value), ...(value === state.own.style ? { sub: "In your app" } : {}), after: inIt(value) })) },
        { title: "Community", options: others.looks.map(({ name, title, repo }) => ({ value: name, title, sub: repo.split("/")[0]!, after: inIt(name) })) },
      ]
    }
    case "theme":
      return [
        { title: "Official", options: ofShadcn(["primary", "chart-1", "chart-3", "chart-5"]) },
        { title: "By tweakcn", options: others.themes.map((theme) => ({ value: theme.name, title: theme.title, after: bands({ ...theme.light, ...theme[now] }, ["primary", "accent", "secondary", "background"]) })) },
      ]
    case "chartColor": return [{ options: ofShadcn(["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) }]
    case "baseColor": return [{ options: BASE_COLORS.map((name) => ({ value: name, title: themeOf(name)!.title, before: dot(themeOf(name)![now]["muted-foreground"]!) })) }]
    case "font": return [{ options: inFont }]
    case "fontHeading": return [{ options: [{ value: "inherit", title: "Same as text" }, ...inFont] }]
    case "iconLibrary": return [{ options: ICONS.map((value) => ({ value, title: capital(value) })) }]
    case "radius": return []
    case "menuColor": return [{ options: MENUS.map((item) => ({ value: item.name, title: item.title })) }]
    case "menuAccent": return [{ options: [{ value: "subtle", title: "Subtle" }, { value: "bold", title: "Bold" }] }]
  }
}

/** The options as they stand in the list. What it is with nothing changed is marked among them, as no value. */
function groupsOf(key: Choice): Group[] {
  const groups = optionsOf(key)
  const own = key !== "style" && broughtBy({ ...state.saved.look, [key]: null }, key) ? null : state.own[key]
  const known = groups.some(({ options }) => options.some(({ value }) => value === own))
  const all = groups.map((group) => ({ ...group, options: group.options.map((option) => (option.value === own ? { ...option, value: null } : option)) }))
  return known || !groups.length ? all : [{ options: [{ value: null, title: key === "style" ? "Your app" : asItComes(key) }] }, ...all]
}
/** To go from one to the next without opening the list. */
export const valuesOf = (key: Choice) => groupsOf(key).flatMap(({ options }) => options.map(({ value }) => value))

function choiceFly(key: Choice) {
  const { look, drafts } = state.saved
  const groups = groupsOf(key)
  const many = groups.reduce((sum, { options }) => sum + options.length, 0) > 10
  const query = state.query.trim().toLowerCase()
  const line = ({ value, title, sub, before = "", after = "", family }: Option) => {
    const on = value === look[key]
    const draft = key === "style" && !on ? drafts[value ?? ""] : undefined
    const small = [sub, draft && `${edits(draft)} change${edits(draft) === 1 ? "" : "s"}`].filter(Boolean).join(", ")
    return `<button data-choice="${key}" data-value="${value ?? ""}" aria-pressed="${on}"><span class="tick">${on ? icon("check") : ""}</span>${before}<span class="two"><span class="name" ${family ? `style="font-family:${text(family)}"` : ""}>${text(title)}</span>${small ? `<small>${text(small)}</small>` : ""}</span>${after}</button>`
  }
  const found = groups
    .map(({ title, options }) => ({ title, options: options.filter((option) => `${option.title} ${option.sub ?? ""}`.toLowerCase().includes(query)) }))
    .filter(({ options }) => options.length)
  return `${many ? `<label class="find">${icon("find")}<input type="text" data-search value="${text(state.query)}" placeholder="Find" aria-label="Find" spellcheck="false" autocomplete="off"></label>` : ""}
    <div class="list">${found.map(({ title, options }) => `${title ? `<h2>${title}</h2>` : ""}${options.map(line).join("")}`).join("") || '<p class="note">Nothing by that name</p>'}</div>`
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
    return { html: `<div class="list"><button data-do="side"><span class="name">Move to the ${other}</span></button><button data-do="hide"><span class="name">Hide until reload</span></button></div>
      <form class="paste" data-paste><input type="text" name="code" placeholder="Paste a preset code" aria-label="Preset code or address of create" spellcheck="false" autocomplete="off"><button>Show</button></form>
      ${state.notice && !state.using ? `<p class="note" role="status">${text(state.notice)}</p>` : ""}`, kind: "menu" }
  }
  return { html: choiceFly(key as Choice), kind: key === "style" ? "styles" : key === "theme" ? "themes" : "choices" }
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
