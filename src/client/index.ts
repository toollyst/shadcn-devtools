import looks from "../../data/looks.json"
import type { ServerState } from "../vite.ts"
import { panelCss } from "./css.ts"

type Vars = Record<string, string>
type Choice = {
  style: string | null
  theme: string | null
  font: string | null
  radius: string | null
}

const KEY = "shadcn-devtools"
const NONE: Choice = { style: null, theme: null, font: null, radius: null }
const RADII = [
  { name: "none", title: "None", value: "0" },
  { name: "small", title: "Small", value: "0.45rem" },
  { name: "medium", title: "Medium", value: "0.625rem" },
  { name: "large", title: "Large", value: "0.875rem" },
]
const BASE_COLORS = ["neutral", "stone", "zinc", "mauve", "olive", "mist", "taupe"]

const saved = read()
let choice: Choice = { ...NONE, ...saved.choice }
let open: boolean = saved.open ?? false
let server: ServerState = { style: null, files: [], baseColor: null }
let waiting = false

function read(): { choice?: Partial<Choice>; open?: boolean } {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}")
  } catch {
    return {}
  }
}

const save = () => localStorage.setItem(KEY, JSON.stringify({ choice, open }))

/** As ui.shadcn.com/create does: Lyra and Sera have no radius, Rhea has no large one. */
function radiusOf({ style, radius }: Choice) {
  if (style === "lyra" || style === "sera") return "none"
  if (style === "rhea" && radius === "large") return "medium"
  return radius
}

const themeOf = (name: string | null) => looks.themes.find((theme) => theme.name === name)
const familyOf = (name: string | null) => looks.fonts.find((font) => font.name === name)

// --- the app -----------------------------------------------------------------

const sheet = document.createElement("style")
sheet.id = "shadcn-devtools-look"

const rule = (selector: string, vars: Vars) => {
  const lines = Object.entries(vars).map(([name, value]) => `--${name}:${value}`)
  return lines.length ? `${selector}{${lines.join(";")}}` : ""
}

function dress() {
  let light: Vars = {}
  let dark: Vars = {}
  const theme = themeOf(choice.theme)
  if (theme) {
    const base = themeOf(server.baseColor ?? "neutral")
    light = { ...(base?.light as Vars), ...(theme.light as Vars) }
    dark = { ...(base?.dark as Vars), ...(theme.dark as Vars) }
    delete light.radius
    delete dark.radius
  }
  const radius = RADII.find((item) => item.name === radiusOf(choice))
  if (radius) light.radius = radius.value

  let css = rule(":root:root", light) + rule(".dark.dark", dark)
  const font = familyOf(choice.font)
  if (font) {
    loadFont(font.title)
    const family = `"${font.title}", ${font.type === "serif" ? "serif" : font.type === "mono" ? "monospace" : "sans-serif"}`
    // Tailwind writes the font itself into `font-sans` when the theme is inline, so set the rule too.
    css += `:root:root{--font-sans:${family};--font-heading:${family}}html:root,.font-sans,.font-heading{font-family:${family}}`
  }
  sheet.textContent = css
  // Last in the head, so that it comes after the app's own colours.
  if (css && document.head.lastElementChild !== sheet) document.head.append(sheet)
  if (!css) sheet.remove()
}

function loadFont(title: string) {
  const id = `shadcn-devtools-font-${title.replaceAll(" ", "-")}`
  if (document.getElementById(id)) return
  const link = document.createElement("link")
  link.id = id
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(title)}:wght@400;500;600;700&display=swap`
  document.head.append(link)
}

function set(next: Partial<Choice>) {
  const style = choice.style
  choice = { ...choice, ...next }
  save()
  dress()
  if (choice.style !== style) askStyle()
  draw()
}

function askStyle() {
  waiting = true
  import.meta.hot?.send("shadcn-devtools:style", choice.style)
}

// --- the panel ---------------------------------------------------------------

const host = document.createElement("div")
host.id = "shadcn-devtools"
host.setAttribute("popover", "manual")
const shadow = host.attachShadow({ mode: "open" })
const panelSheet = new CSSStyleSheet()
panelSheet.replaceSync(panelCss)
shadow.adoptedStyleSheets = [panelSheet]

const button = (group: keyof Choice, value: string | null, label: string, extra = "") => {
  const current = group === "radius" ? radiusOf(choice) : choice[group]
  return `<button data-set="${group}" data-value="${value ?? ""}" aria-pressed="${current === value}" ${extra}>${label}</button>`
}

function status() {
  if (waiting) return "Switching…"
  const known = server.files.filter((file) => file.installed)
  if (!known.length) return "No shadcn/ui component is loaded on this page yet."
  const own = [...new Set(known.map((file) => file.installed))].join(", ")
  if (!server.style) return `Your own look: ${own}. ${known.length} components loaded.`
  const edited = known.filter((file) => file.edited)
  const not = server.files.filter((file) => !file.installed || file.missing)
  let text = `${known.length} components shown in ${server.style}.`
  if (edited.length) text += ` Your changes kept in ${edited.map((file) => file.name).join(", ")}.`
  if (not.length) text += ` Not fully switched: ${not.map((file) => file.name).join(", ")}.`
  return text
}

function draw() {
  const top = shadow.querySelector(".body")?.scrollTop ?? 0
  const focus = (shadow.activeElement as HTMLElement | null)?.dataset
  const touched = Object.values(choice).some(Boolean)
  const themes = looks.themes.filter((theme) => !BASE_COLORS.includes(theme.name) || theme.name === (server.baseColor ?? "neutral"))
  const locked = choice.style === "lyra" || choice.style === "sera"

  shadow.innerHTML = open
    ? `<section class="panel" role="region" aria-label="shadcn devtools">
        <header><strong>shadcn devtools</strong>
          <button data-do="reset" class="plain" ${touched ? "" : "disabled"}>Reset</button>
          <button data-do="close" class="plain" aria-label="Close">✕</button>
        </header>
        <div class="body">
          <h2>Style</h2>
          <div class="grid">${button("style", null, "Yours")}${looks.styles.map((name) => button("style", name, name)).join("")}</div>
          <h2>Theme</h2>
          <div class="grid">${button("theme", null, "Yours")}${themes
            .map((theme) => button("theme", theme.name, `<i style="background:${(theme.light as Vars).primary}"></i>${theme.title}`))
            .join("")}</div>
          <h2>Font</h2>
          <select data-pick="font" aria-label="Font"><option value="">Yours</option>${["sans", "serif", "mono"]
            .map(
              (type) =>
                `<optgroup label="${type}">${looks.fonts
                  .filter((font) => font.type === type)
                  .map((font) => `<option value="${font.name}" ${font.name === choice.font ? "selected" : ""}>${font.title}</option>`)
                  .join("")}</optgroup>`
            )
            .join("")}</select>
          <h2>Radius ${locked ? `<small>${choice.style} has none</small>` : ""}</h2>
          <div class="grid">${button("radius", null, "Yours", locked ? "disabled" : "")}${RADII.map((item) =>
            button("radius", item.name, item.title, locked || (choice.style === "rhea" && item.name === "large") ? "disabled" : "")
          ).join("")}</div>
        </div>
        <footer aria-live="polite">${status()}<br>No file is changed.</footer>
      </section>`
    : `<button class="opener" data-do="open" aria-label="Open shadcn devtools" ${touched ? "data-touched" : ""}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M20 12 12 20M19 4 4 19"/></svg>
      </button>`

  const body = shadow.querySelector(".body")
  if (body) body.scrollTop = top
  if (focus?.set) shadow.querySelector<HTMLElement>(`[data-set="${focus.set}"][data-value="${focus.value}"]`)?.focus()
}

function press(target: HTMLElement) {
  const { set: group, value, do: act } = target.dataset
  if (group) set({ [group]: value || null })
  else if (act === "reset") set({ ...NONE })
  else if (act) {
    open = act === "open"
    save()
    draw()
  }
}

// An open menu or dialog of the app closes on a press outside it. A press on the
// panel is ours alone, so that a menu can stay open while its style changes.
const ours = (event: Event) => event.composedPath().includes(host)
for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "focusin", "focusout"]) {
  window.addEventListener(
    type,
    (event) => {
      if (!ours(event)) return
      event.stopImmediatePropagation()
      const inner = event.composedPath()[0]
      const control = inner instanceof Element ? inner.closest<HTMLElement>("button") : null
      if (type === "mousedown" && !(inner instanceof HTMLSelectElement)) event.preventDefault()
      if (type === "click" && control && !(control as HTMLButtonElement).disabled) press(control)
    },
    { capture: true, passive: false }
  )
}
shadow.addEventListener("change", (event) => {
  const target = event.target
  if (target instanceof HTMLSelectElement) set({ font: target.value || null })
})

import.meta.hot?.on("shadcn-devtools:state", (state: ServerState) => {
  server = state
  waiting = false
  dress()
  draw()
})

function start() {
  document.documentElement.append(host)
  host.showPopover?.()
  dress()
  draw()
  // The server keeps the style in memory: tell it ours, or hear what is loaded.
  if (choice.style) askStyle()
  import.meta.hot?.send("shadcn-devtools:hello", null)
  window.addEventListener("load", () => import.meta.hot?.send("shadcn-devtools:hello", null))
}
if (document.body) start()
else document.addEventListener("DOMContentLoaded", start)
