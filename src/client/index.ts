import type { ApplyAnswer, ServerState } from "../protocol.ts"
import { generateRandomConfig } from "../vendor/preset.ts"
import { contrast, read, write, type Oklch } from "./color.ts"
import { panelCss } from "./css.ts"
import { showIcons } from "./icons.ts"
import { apply, listen, sendPreview, undoApply } from "./link.ts"
import {
  BASE_COLORS, beyondCode, fonts, fontUrl, fromCode, ICONS, MENUS, NO_TOKENS, OWN, otherLook, others, otherTheme, previewOf, RADII, show, shownRadius, styles, themeOf,
  themes, themeVars, toCode, toCss, type Choice, type Look, type Own, type Shadow, type Tokens,
} from "./look.ts"

type Tab = "look" | "tokens" | "use"
type Mode = "light" | "dark"
type Saved = { look: Look; locks: Choice[]; open: boolean; tab: Tab; side: "left" | "right"; mode: Mode | null }

const KEY = "shadcn-devtools"
const FIRST: Saved = { look: OWN, locks: [], open: false, tab: "look", side: "right", mode: null }

function load(): Saved {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    return { ...FIRST, ...kept, look: { ...OWN, ...kept.look, tokens: { ...NO_TOKENS, ...kept.look?.tokens } } }
  } catch {
    return FIRST
  }
}

let saved = load()
let server: ServerState = {
  preview: previewOf(OWN), files: [], applied: null,
  app: { style: null, baseColor: null, iconLibrary: null, menuColor: "default", menuAccent: "subtle" },
}
const past: Look[] = []
const future: Look[] = []
let own: Own = { ...OWN, tokens: undefined } as unknown as Own
let waiting = false
let openToken: string | null = null
let plan: ApplyAnswer | null = null
let notice = ""
let copied = ""
let moreThemes = false

const save = () => localStorage.setItem(KEY, JSON.stringify(saved))
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const touched = () => !same(saved.look, OWN)

// --- the app -----------------------------------------------------------------

const root = document.documentElement
const sheet = document.createElement("style")
sheet.id = "shadcn-devtools-look"
const mode = (): Mode => (root.classList.contains("dark") ? "dark" : "light")

function dress() {
  const shown = show(saved.look, server.app)
  const block = (selector: string, vars: Record<string, string>) => {
    const lines = Object.entries(vars).map(([name, value]) => `--${name}:${value}`)
    return lines.length ? `${selector}{${lines.join(";")}}` : ""
  }
  let css = block(":root:root", shown.light) + block(".dark.dark", shown.dark)
  for (const name of shown.load) loadFont(name)
  // Tailwind writes the font itself into `font-sans` when the theme is inline, so set the rules too.
  if (shown.sans) css += `:root:root{--font-sans:${shown.sans}}html:root,.font-sans{font-family:${shown.sans}}`
  if (shown.heading) css += `:root:root{--font-heading:${shown.heading}}.font-heading{font-family:${shown.heading}}`
  if (shown.tracking) css += `body{letter-spacing:${shown.tracking}}`
  if (sheet.textContent !== css) sheet.textContent = css
  // Last in the head, so that it comes after the app's own colours.
  if (css && document.head.lastElementChild !== sheet) document.head.append(sheet)
  if (!css) sheet.remove()
  void showIcons(saved.look.iconLibrary)
}

function loadFont(title: string) {
  const id = `shadcn-devtools-font-${title.replaceAll(" ", "-")}`
  if (document.getElementById(id)) return
  document.head.append(Object.assign(document.createElement("link"), { id, rel: "stylesheet", href: fontUrl(title) }))
}

/** Reads what can be known of the app's own look, with ours taken off for a moment. */
function readOwn() {
  const parent = sheet.parentNode
  sheet.remove()
  const style = getComputedStyle(root)
  const plain = (value: string | undefined) => (value ?? "").replace(/\s+/g, "")
  const primary = plain(style.getPropertyValue("--primary"))
  const text = getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "").trim()
  const radius = style.getPropertyValue("--radius").trim()
  const { app } = server
  own = {
    style: app.style?.replace(/^(base|radix|aria|ui-sdk)-/, "") ?? null,
    baseColor: app.baseColor,
    theme:
      themes.find((theme) => plain(theme[mode()].primary) === primary && (theme.name === app.baseColor || !BASE_COLORS.includes(theme.name)))?.name ??
      app.baseColor,
    chartColor: null,
    font: fonts.find((font) => font.title === text)?.name ?? null,
    fontHeading: "inherit",
    iconLibrary: app.iconLibrary,
    radius: radius === "0.625rem" ? "default" : (RADII.find((item) => item.value === radius)?.name ?? null),
    menuColor: app.menuColor,
    menuAccent: app.menuAccent,
  }
  if (parent) dress()
}

function setLook(look: Look, step = true) {
  if (same(look, saved.look)) return
  if (step) {
    past.push(saved.look)
    if (past.length > 100) past.shift()
    future.length = 0
  }
  const before = previewOf(saved.look)
  saved = { ...saved, look }
  plan = null
  notice = copied = ""
  save()
  dress()
  if (!same(before, previewOf(look))) {
    waiting = true
    void sendPreview(previewOf(look))
  }
}

const choose = (part: Partial<Look>) => setLook({ ...saved.look, ...part })
const tune = (part: Partial<Tokens>, step = true) => setLook({ ...saved.look, tokens: { ...saved.look.tokens, ...part } }, step)

function go(from: Look[], to: Look[]) {
  const look = from.pop()
  if (!look) return
  to.push(saved.look)
  setLook(look, false)
}

function setMode(next: Mode) {
  root.classList.toggle("dark", next === "dark")
  if (root.classList.contains("light") && next === "dark") root.classList.remove("light")
  if (root.style.colorScheme) root.style.colorScheme = next
  saved = { ...saved, mode: next }
  save()
}

function shuffle() {
  const random = generateRandomConfig() as unknown as Record<string, string>
  const next: Look = { ...saved.look }
  for (const key of Object.keys(OWN) as Array<keyof Look>) {
    if (key === "tokens" || saved.locks.includes(key)) continue
    next[key] = random[key] ?? null
  }
  // Create, too, keeps to colours and charts that go together.
  if (!saved.locks.includes("baseColor") && !themeOf(next.baseColor)) next.baseColor = "neutral"
  if (!saved.locks.includes("theme")) {
    const fitting = themes.filter((theme) => theme.name === next.baseColor || !BASE_COLORS.includes(theme.name))
    next.theme = fitting[Math.floor(Math.random() * fitting.length)]!.name
  }
  if (!saved.locks.includes("chartColor")) next.chartColor = next.theme
  if (!saved.locks.includes("fontHeading") && Math.random() < 0.6) next.fontHeading = "inherit"
  setLook(next)
}

// --- the panel ---------------------------------------------------------------

const host = document.createElement("div")
host.id = "shadcn-devtools"
host.setAttribute("popover", "manual")
const shadow = host.attachShadow({ mode: "open" })
const panelSheet = new CSSStyleSheet()
panelSheet.replaceSync(panelCss)
shadow.adoptedStyleSheets = [panelSheet]

const text = (value: string) => value.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`)
const ICON: Record<string, string> = {
  undo: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  redo: "m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
  shuffle: "M3 7h3c5 0 7 10 12 10h3M3 17h3c1.700 0 3-1.200 4.200-2.700M14 9.500C15.200 8 16.400 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3",
  light: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400",
  dark: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10",
  side: "M4 5h16v14H4zM9 5v14",
  close: "M6 6l12 12M18 6 6 18",
  locked: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  unlocked: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.800-1",
  open: "M20 12 12 20M19 4 4 19",
}
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[name]}"/></svg>`
const tool = (act: string, label: string, name = act, off = false) =>
  `<button class="tool" data-do="${act}" aria-label="${label}" title="${label}" ${off ? "disabled" : ""}>${icon(name)}</button>`

const head = (key: Choice | null, title: string, note = "") => {
  const locked = key && saved.locks.includes(key)
  const lock = key
    ? `<button class="lock" data-lock="${key}" aria-pressed="${Boolean(locked)}" title="${locked ? "Shuffle may change it again" : "Keep it when shuffling"}" aria-label="Lock ${title.toLowerCase()}">${icon(locked ? "locked" : "unlocked")}</button>`
    : ""
  return `<div class="head"><h2>${title}${note && ` <small>${note}</small>`}</h2>${lock}</div>`
}
const pick = (key: Choice, value: string | null, label: string, off = false) => {
  const now = key === "radius" ? shownRadius(saved.look) : saved.look[key]
  return `<button data-set="${key}" data-value="${value ?? ""}" aria-pressed="${now === value}" ${off ? "disabled" : ""}>${label}</button>`
}
const dot = (color: string) => `<i style="background:${text(color)}"></i>`
const picker = (key: Choice, options: string, title: string) => `<select data-pick="${key}" aria-label="${title}">${options}</select>`
const option = (value: string, label: string, now: string | null) => `<option value="${value}" ${(now ?? "") === value ? "selected" : ""}>${label}</option>`

const fontOptions = (key: "font" | "fontHeading") =>
  option("", "Yours", saved.look[key]) +
  (key === "fontHeading" ? option("inherit", "Same as text", saved.look[key]) : "") +
  ["sans", "serif", "mono"]
    .map((type) => `<optgroup label="${type}">${fonts.filter((font) => font.type === type).map((font) => option(font.name, font.title, saved.look[key])).join("")}</optgroup>`)
    .join("")

function lookTab() {
  const { look } = saved
  const base = look.baseColor ?? server.app.baseColor ?? "neutral"
  const coloured = themes.filter((theme) => theme.name === base || !BASE_COLORS.includes(theme.name))
  const by = otherLook(look.style)
  const flat = look.style === "lyra" || look.style === "sera"
  const now = mode()
  return `
    ${head("style", "Style")}
    <div class="grid">${pick("style", null, "Yours")}${styles.map((name) => pick("style", name, name.replace("-", " "))).join("")}</div>
    <h3>By others</h3>
    <div class="grid two named">${others.looks.map((one) => pick("style", one.name, `<span>${text(one.title)}</span>`)).join("")}</div>
    ${by ? `<p class="note">${text(by.title)}, <a href="https://github.com/${text(by.repo)}" target="_blank" rel="noreferrer">${text(by.repo)}</a>, ${text(by.license)}. Only its classes and colors are used, on your own components.${Object.keys(by.light).length && !Object.keys(by.dark).length ? " It has no dark colors." : ""}</p>` : ""}
    ${head("baseColor", "Base color")}
    <div class="grid">${pick("baseColor", null, "Yours")}${BASE_COLORS.map((name) => pick("baseColor", name, dot(themeOf(name)!.light["muted-foreground"]!) + name)).join("")}</div>
    ${head("theme", "Theme")}
    <div class="grid">${pick("theme", null, "Yours")}${coloured.map((theme) => pick("theme", theme.name, dot(theme[now].primary!) + theme.title)).join("")}</div>
    <button class="more" data-do="more" aria-expanded="${moreThemes || Boolean(otherTheme(look.theme))}">${others.themes.length} themes by tweakcn</button>
    ${moreThemes || otherTheme(look.theme) ? `<div class="grid two named">${others.themes.map((theme) => pick("theme", theme.name, dot(theme[now].primary!) + dot(theme[now].background!) + `<span>${text(theme.title)}</span>`)).join("")}</div>` : ""}
    ${head("chartColor", "Chart color")}
    ${picker("chartColor", option("", "Same as theme", look.chartColor) + coloured.map((theme) => option(theme.name, theme.title, look.chartColor)).join(""), "Chart color")}
    ${head("font", "Font")}${picker("font", fontOptions("font"), "Font")}
    ${head("fontHeading", "Heading font")}${picker("fontHeading", fontOptions("fontHeading"), "Heading font")}
    ${head("iconLibrary", "Icons")}
    <div class="grid">${pick("iconLibrary", null, "Yours")}${ICONS.map((name) => pick("iconLibrary", name, name)).join("")}</div>
    ${head("radius", "Radius", flat ? `${look.style} has none` : "")}
    <div class="grid">${pick("radius", null, "Yours", flat)}${RADII.map((item) => pick("radius", item.name, item.title, flat || (look.style === "rhea" && item.name === "large"))).join("")}</div>
    ${head("menuColor", "Menu")}
    <div class="grid two">${pick("menuColor", null, "Yours")}${MENUS.map((item) => pick("menuColor", item.name, item.title)).join("")}</div>
    ${head("menuAccent", "Menu accent")}
    <div class="grid">${pick("menuAccent", null, "Yours")}${pick("menuAccent", "subtle", "Subtle")}${pick("menuAccent", "bold", "Bold")}</div>`
}

const GROUPS: Array<[string, string[]]> = [
  ["Page", ["background", "foreground", "muted", "muted-foreground", "border", "input", "ring"]],
  ["Main", ["primary", "primary-foreground", "secondary", "secondary-foreground", "accent", "accent-foreground", "destructive"]],
  ["Surfaces", ["card", "card-foreground", "popover", "popover-foreground"]],
  ["Charts", ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]],
  ["Sidebar", ["sidebar", "sidebar-foreground", "sidebar-primary", "sidebar-primary-foreground", "sidebar-accent", "sidebar-accent-foreground", "sidebar-border", "sidebar-ring"]],
]
const BLACK: Oklch = { l: 0, c: 0, h: 0, a: 1 }
const colour = (name: string) => read(`var(--${name})`, document.body) ?? BLACK
/** The colour that a text colour is read on, or the text on a ground. */
function pairOf(name: string): [front: string, back: string] | null {
  if (name === "foreground" || name === "background") return ["foreground", "background"]
  if (name === "muted-foreground") return [name, "background"]
  if (name.endsWith("-foreground")) return [name, name.replace("-foreground", "")]
  return GROUPS.some(([, names]) => names.includes(`${name}-foreground`)) ? [`${name}-foreground`, name] : null
}

function reading(name: string) {
  const pair = pairOf(name)
  if (!pair) return ""
  const ratio = contrast(colour(pair[0]), colour(pair[1]), colour("background"))
  return `Text contrast ${ratio.toFixed(1)}${ratio >= 4.5 ? ", easy to read" : ratio >= 3 ? ", for large text only" : ", hard to read"}`
}

const slider = (key: string, label: string, value: number, min: number, max: number, step: number, unit = "") =>
  `<label class="slide"><span>${label}</span><input type="range" data-slide="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${round(value)}${unit}</output></label>`
const round = (value: number) => Number(value.toFixed(3))

const SHADOW: Shadow = { strength: 1, distance: 1, blur: 1, color: "oklch(0 0 0)" }

function tokensTab() {
  const { tokens } = saved.look
  const now = mode()
  const number = (name: string, otherwise: number) => Number.parseFloat(getComputedStyle(root).getPropertyValue(`--${name}`)) || otherwise
  const back = (key: string, on: boolean) => `<button class="lock" data-back="${key}" ${on ? "" : "hidden"} title="Back to before" aria-label="Back to before">${icon("undo")}</button>`
  const colours = GROUPS.map(([title, names]) => {
    const rows = names
      .filter((name) => getComputedStyle(root).getPropertyValue(`--${name}`))
      .map((name) => {
        const value = colour(name)
        const row = `<div class="token"><button data-token="${name}" aria-expanded="${openToken === name}">${dot(write(value))}<span>${name}</span></button>${back(name, name in tokens[now])}</div>`
        if (openToken !== name) return row
        return `${row}<div class="edit" data-edit="${name}">
          ${slider("l", "Lightness", value.l, 0, 1, 0.005)}
          ${slider("c", "Color", value.c, 0, 0.37, 0.002)}
          ${slider("h", "Hue", value.h, 0, 360, 1, "°")}
          ${slider("a", "Opacity", value.a, 0, 1, 0.01)}
          <input type="text" data-text-of="${name}" value="${write(value)}" aria-label="${name} value" spellcheck="false">
          <p class="note" data-contrast>${reading(name)}</p>
        </div>`
      })
    return rows.length ? `${head(null, title)}${rows.join("")}` : ""
  }).join("")
  const shade = tokens.shadow ?? SHADOW
  return `
    <p class="note">${now === "dark" ? "Dark" : "Light"} colors. Switch with the ${now === "dark" ? "moon" : "sun"} above for the others.</p>
    <div class="head"><h2>Radius</h2>${back("radius", tokens.radius !== null)}</div>
    ${slider("radius", "Corners", tokens.radius ?? number("radius", 0), 0, 2, 0.025, "rem")}
    <div class="head"><h2>Spacing</h2>${back("spacing", tokens.spacing !== null)}</div>
    ${slider("spacing", "Room", tokens.spacing ?? number("spacing", 0.25), 0.15, 0.35, 0.005, "rem")}
    <div class="head"><h2>Letters</h2>${back("tracking", tokens.tracking !== null)}</div>
    ${slider("tracking", "Spacing", tokens.tracking ?? 0, -0.05, 0.1, 0.005, "em")}
    <div class="head"><h2>Shadow</h2>${back("shadow", tokens.shadow !== null)}</div>
    ${slider("strength", "Strength", shade.strength, 0, 5, 0.1, "×")}
    ${slider("distance", "Distance", shade.distance, 0, 4, 0.1, "×")}
    ${slider("blur", "Blur", shade.blur, 0, 4, 0.1, "×")}
    ${slider("tint", "Hue", (read(shade.color, document.body) ?? BLACK).h, 0, 360, 1, "°")}
    ${colours}`
}

function useTab() {
  const code = toCode(saved.look, own)
  const beyond = beyondCode(saved.look)
  const line = (label: string, value: string, act: string) =>
    `<div class="copy"><code title="${text(value)}">${text(value)}</code><button data-copy="${act}">${copied === act ? "Copied" : label}</button></div>`
  const applied = server.applied
  const planned = plan && !plan.error
  return `
    ${head(null, "Preset code")}
    ${line("Copy", code, "code")}
    ${beyond.length ? `<p class="note">${text(beyond.join(", "))}: not in the code, as create does not have it. Copy the CSS, or write to files.</p>` : ""}
    <form class="copy" data-paste><input type="text" name="code" placeholder="Paste a code or create address" aria-label="Preset code or address" spellcheck="false"><button>Show</button></form>
    ${head(null, "Take it by hand")}
    ${line("Copy", `npx shadcn@latest apply --preset ${code}`, "command")}
    <button class="wide" data-copy="css" ${touched() ? "" : "disabled"}>${copied === "css" ? "Copied" : "Copy CSS"}</button>
    <p class="note">The shadcn command installs the components anew: changes you made in them are lost.</p>
    ${head(null, "Write to files")}
    <p class="note">Changes only the classes in your components and the variables in your CSS, and keeps your own changes. It can be taken back later, even after you edited the files.</p>
    ${
      planned
        ? `<div class="plan"><strong>${plan!.files.length ? `${plan!.files.length} files will change` : "Nothing to change"}</strong><ul>${plan!.files.map((file) => `<li>${text(file)}</li>`).join("")}</ul>${
            plan!.kept.length ? `<strong>Left as they are, wholly or in part</strong><ul>${plan!.kept.map((file) => `<li>${text(file)}</li>`).join("")}</ul>` : ""
          }${saved.look.iconLibrary ? `<p class="note">Icons are not written: that needs a package, so use the shadcn command.</p>` : ""}</div>
          <div class="pair"><button data-do="unplan">Cancel</button><button class="main" data-do="apply" ${plan!.files.length ? "" : "disabled"}>Write ${plan!.files.length} files</button></div>`
        : `<button class="wide" data-do="plan" ${touched() ? "" : "disabled"}>See what would change</button>`
    }
    ${applied && !planned ? `<div class="plan"><strong>Written ${text(new Date(applied.at).toLocaleString())}</strong><p class="note">${text(applied.title)}, ${applied.files} files</p></div><button class="wide" data-do="undo-apply">Take it back</button>` : ""}
    ${notice ? `<p class="note" role="status">${text(notice)}</p>` : ""}`
}

function status() {
  if (waiting) return "Switching…"
  const known = server.files.filter((file) => file.installed)
  if (!known.length) return "No shadcn/ui component is loaded on this page yet."
  const { style } = server.preview
  const names = (files: typeof known) => {
    const all = files.map((file) => file.name)
    return all.length > 4 ? `${all.slice(0, 4).join(", ")} and ${all.length - 4} more` : all.join(", ")
  }
  if (!style) {
    const count = new Map<string, number>()
    for (const { installed } of known) count.set(installed, (count.get(installed) ?? 0) + 1)
    const [most] = [...count].sort((a, b) => b[1] - a[1])[0]!
    return `Your own style: ${most}. ${known.length} components.`
  }
  const edited = known.filter((file) => file.edited)
  const not = server.files.filter((file) => !file.installed || file.missing)
  return `${known.length} components in ${otherLook(style)?.title ?? style.replace("-", " ")}.${edited.length ? ` Your changes kept in ${names(edited)}.` : ""}${not.length ? ` Not fully switched: ${names(not)}.` : ""}`
}

function draw() {
  const before = shadow.querySelector(".body")
  const top = before?.scrollTop ?? 0
  const sameTab = before?.getAttribute("data-tab") === saved.tab
  const focus = (shadow.activeElement as HTMLElement | null)?.dataset
  const dark = mode() === "dark"
  host.dataset.side = saved.side
  shadow.innerHTML = saved.open
    ? `<section class="panel" role="region" aria-label="shadcn devtools">
        <header>
          <div class="tools">${tool("undo", "Undo", "undo", !past.length)}${tool("redo", "Redo", "redo", !future.length)}${tool("shuffle", "Shuffle")}${tool("mode", dark ? "Show light" : "Show dark", dark ? "dark" : "light")}</div>
          <button class="plain" data-do="reset" ${touched() ? "" : "disabled"}>Reset</button>
          ${tool("side", "Move to the other side")}${tool("close", "Close")}
        </header>
        <nav>${(["look", "tokens", "use"] as Tab[]).map((tab) => `<button data-tab-to="${tab}" aria-pressed="${saved.tab === tab}">${{ look: "Look", tokens: "Fine-tune", use: "Use it" }[tab]}</button>`).join("")}</nav>
        <div class="body" data-tab="${saved.tab}">${{ look: lookTab, tokens: tokensTab, use: useTab }[saved.tab]()}</div>
        <footer aria-live="polite">${status()}</footer>
      </section>`
    : `<button class="opener" data-do="open" aria-label="Open shadcn devtools" title="shadcn devtools" ${touched() ? "data-touched" : ""}>${icon("open")}</button>`
  const body = shadow.querySelector(".body")
  if (body && sameTab) body.scrollTop = top
  const key = focus && (["set", "do", "lock", "tabTo", "pick", "slide", "token", "copy", "back"] as const).find((name) => focus[name] !== undefined)
  if (key) {
    const name = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    const value = focus.value !== undefined && key === "set" ? `[data-value="${focus.value}"]` : ""
    shadow.querySelector<HTMLElement>(`[data-${name}="${focus[key]}"]${value}`)?.focus({ preventScroll: true })
  }
}

async function copy(what: string) {
  const code = toCode(saved.look, own)
  const value = what === "css" ? toCss(saved.look, server.app) : what === "command" ? `npx shadcn@latest apply --preset ${code}` : code
  try {
    await navigator.clipboard.writeText(value)
    copied = what
  } catch {
    notice = "The browser did not let the text be copied."
  }
  draw()
}

const title = () =>
  (Object.entries(saved.look) as Array<[string, unknown]>)
    .filter(([key, value]) => key !== "tokens" && value !== null)
    .map(([, value]) => otherLook(value as string)?.title ?? otherTheme(value as string)?.title ?? value)
    .join(", ") || "Fine adjustments"

async function write_(dry: boolean) {
  const { look } = saved
  const shown = show(look, server.app)
  const answer = await apply({
    title: title(), style: look.style, menuColor: look.menuColor as never, light: shown.light, dark: shown.dark,
    theme: themeVars(look, shown), fonts: shown.load, tracking: shown.tracking,
    config: { ...(look.baseColor ? { baseColor: look.baseColor } : {}), ...(look.menuAccent ? { menuAccent: look.menuAccent } : {}) },
    dry,
  })
  notice = answer.error ?? ""
  if (dry || answer.error) plan = answer.error ? null : answer
  else {
    // What is in the files now is the app's own look.
    const icons = look.iconLibrary
    past.length = future.length = 0
    setLook({ ...OWN, iconLibrary: icons }, false)
    past.length = 0
    notice = `Written to ${answer.files.length} files.`
  }
  draw()
  const body = shadow.querySelector(".body")
  body?.scrollTo(0, body.scrollHeight)
}

function press(target: HTMLElement) {
  const { set, value, do: act, lock, tabTo, token, copy: what, back } = target.dataset
  if (what) return void copy(what)
  if (set) choose({ [set]: value || null })
  else if (lock) {
    const key = lock as Choice
    saved = { ...saved, locks: saved.locks.includes(key) ? saved.locks.filter((other) => other !== key) : [...saved.locks, key] }
    save()
  } else if (tabTo) {
    saved = { ...saved, tab: tabTo as Tab }
    save()
  } else if (token) openToken = openToken === token ? null : token
  else if (back) {
    if (back in NO_TOKENS) tune({ [back]: null })
    else {
      const rest = { ...saved.look.tokens[mode()] }
      delete rest[back as string]
      tune({ [mode()]: rest })
    }
  } else if (act === "open" || act === "close") {
    saved = { ...saved, open: act === "open" }
    save()
  } else if (act === "side") {
    saved = { ...saved, side: saved.side === "left" ? "right" : "left" }
    save()
  } else if (act === "undo") go(past, future)
  else if (act === "redo") go(future, past)
  else if (act === "reset") {
    setLook(OWN)
    openToken = null
  } else if (act === "shuffle") shuffle()
  else if (act === "mode") setMode(mode() === "dark" ? "light" : "dark")
  else if (act === "plan") return void write_(true)
  else if (act === "apply") return void write_(false)
  else if (act === "more") moreThemes = !moreThemes
  else if (act === "unplan") plan = null
  else if (act === "undo-apply") {
    return void undoApply().then((answer) => {
      notice =
        answer.error ??
        `Taken back in ${answer.files.length} files; what you edited since is kept.${answer.kept.length ? ` Not taken back: ${answer.kept.join(", ")}.` : ""}`
      draw()
    })
  }
  draw()
}

/** One moving slider: the app follows at once, the panel is not drawn anew under the hand. */
let sliding = false
function slide(input: HTMLInputElement) {
  const key = input.dataset.slide!
  const value = Number(input.value)
  const unit = input.nextElementSibling!.textContent!.replace(/^[\d.-]+/, "")
  input.nextElementSibling!.textContent = `${round(value)}${unit}`
  const step = !sliding
  sliding = true
  const { tokens } = saved.look
  if (key === "radius" || key === "spacing" || key === "tracking") return tune({ [key]: value }, step)
  if (key === "strength" || key === "distance" || key === "blur" || key === "tint") {
    const shade = tokens.shadow ?? SHADOW
    return tune({ shadow: key === "tint" ? { ...shade, color: `oklch(0.35 0.12 ${value})` } : { ...shade, [key]: value } }, step)
  }
  const edit = input.closest<HTMLElement>("[data-edit]")!
  const name = edit.dataset.edit!
  const part = (which: string) => Number(edit.querySelector<HTMLInputElement>(`[data-slide="${which}"]`)!.value)
  const next = write({ l: part("l"), c: part("c"), h: part("h"), a: part("a") })
  edit.querySelector<HTMLInputElement>("[data-text-of]")!.value = next
  shadow.querySelector<HTMLElement>(`[data-token="${name}"] i`)!.style.background = next
  tune({ [mode()]: { ...tokens[mode()], [name]: next } }, step)
  edit.querySelector("[data-contrast]")!.textContent = reading(name)
}

// An open menu or dialog of the app closes on a press outside it. A press on the
// panel is ours alone, so that a menu can stay open while its style changes.
const ours = (event: Event) => event.composedPath().includes(host)
const field = (target: EventTarget | undefined) => target instanceof HTMLSelectElement || target instanceof HTMLInputElement
for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "focusin", "focusout", "keydown", "keyup"]) {
  window.addEventListener(
    type,
    (event) => {
      if (!ours(event)) return
      event.stopImmediatePropagation()
      const inner = event.composedPath()[0]
      const control = inner instanceof Element ? inner.closest("button") : null
      if (type === "mousedown" && !field(inner)) event.preventDefault()
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape" && !field(inner)) press(closer())
      if (type === "click" && control && !control.disabled && !control.form) press(control)
    },
    { capture: true, passive: false }
  )
}
function closer() {
  const button = document.createElement("button")
  button.dataset.do = "close"
  return button
}

shadow.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.dataset.slide) slide(event.target)
})
shadow.addEventListener("change", (event) => {
  const { target } = event
  if (target instanceof HTMLSelectElement) choose({ [target.dataset.pick!]: target.value || null })
  else if (target instanceof HTMLInputElement && target.dataset.textOf) {
    const value = read(target.value, document.body)
    if (value) tune({ [mode()]: { ...saved.look.tokens[mode()], [target.dataset.textOf]: write(value) } })
  } else if (target instanceof HTMLInputElement && target.dataset.slide) sliding = false
  else return
  draw()
})
shadow.addEventListener("submit", (event) => {
  event.preventDefault()
  const form = event.target as HTMLFormElement
  const look = fromCode(new FormData(form).get("code") as string)
  if (look) setLook(look)
  notice = look ? "" : "That is not a code of ui.shadcn.com/create."
  draw()
})

// --- together ----------------------------------------------------------------

let lastPress = -Infinity
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, (event) => event.isTrusted && !ours(event) && (lastPress = performance.now()), { capture: true, passive: true })
}
new MutationObserver(() => {
  if (saved.mode && mode() !== saved.mode) {
    // An app sets its own mode as it starts. After a press in the app it is the person who switched it there.
    if (performance.now() - lastPress > 1000) return setMode(saved.mode)
    saved = { ...saved, mode: mode() }
    save()
  }
  if (saved.open) draw()
}).observe(root, { attributes: true, attributeFilter: ["class"] })

// Tabs of one app show one look, since the dev server has one for all.
window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return
  saved = { ...load(), open: saved.open, tab: saved.tab }
  dress()
  draw()
})

async function beginAgain() {
  const key = `${KEY}-reloads`
  const lately = (JSON.parse(sessionStorage.getItem(key) ?? "[]") as number[]).filter((at) => Date.now() - at < 10_000)
  await sendPreview(previewOf(saved.look))
  // Not on and on, should something else keep changing it.
  if (lately.length >= 3) return
  sessionStorage.setItem(key, JSON.stringify([...lately, Date.now()]))
  location.reload()
}

function start() {
  root.append(host)
  host.showPopover?.()
  if (saved.mode) setMode(saved.mode)
  dress()
  draw()
  let known = ""
  let first = true
  listen(
    () => void sendPreview(previewOf(saved.look)),
    (state) => {
      server = state
      // The page's files came in another look than this browser wants, since the dev server learns
      // of it only now. Nothing is lost by loading the page once more, as it has only begun.
      if (first && !same(state.preview, previewOf(saved.look))) void beginAgain()
      first = false
      waiting = !same(state.preview, previewOf(saved.look))
      const app = JSON.stringify(state.app) + state.applied?.at
      if (app !== known) readOwn()
      known = app
      dress()
      // Not while a slider is held: drawing would take it out of the hand.
      if (!sliding) draw()
    }
  )
}
if (document.body) start()
else document.addEventListener("DOMContentLoaded", start)
