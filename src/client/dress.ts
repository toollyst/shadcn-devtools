/** Puts the look on the app: variables, fonts and icons here, components through the dev server. */
import { generateRandomConfig } from "../vendor/preset.ts"
import { read } from "./color.ts"
import { showIcons } from "./icons.ts"
import { sendPreview } from "./link.ts"
import { BASE_COLORS, changed, edits, fonts, fontUrl, OWN, previewOf, RADII, show, themeOf, themes, type Choice, type Look, type Tokens } from "./look.ts"
import { alike, isMade, parse } from "./made.ts"
import { keep, KEY, same, saveSteps, state, whole, type Mode } from "./state.ts"

const root = document.documentElement
const sheet = document.createElement("style")
sheet.id = "shadcn-devtools-look"
export const mode = (): Mode => (root.classList.contains("dark") ? "dark" : "light")
export const variable = (name: string) => getComputedStyle(root).getPropertyValue(`--${name}`).trim()

export function dress() {
  const { look } = state.saved
  const shown = show(look, state.server.app)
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
  void showIcons(look.iconLibrary)
}

function loadFont(title: string) {
  const id = `shadcn-devtools-font-${title.replaceAll(" ", "-")}`
  if (document.getElementById(id)) return
  document.head.append(Object.assign(document.createElement("link"), { id, rel: "stylesheet", href: fontUrl(title) }))
}

let samples = false
/**
 * The fonts of the list, each with only the letters of the names. Under names of our own, since
 * the app may use one of them, whole.
 */
export async function loadSamples() {
  if (samples) return
  samples = true
  const letters = [...new Set(fonts.map((font) => font.title).join(""))].join("")
  const families = fonts.map((font) => `family=${encodeURIComponent(font.title)}`).join("&")
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${families}&text=${encodeURIComponent(letters)}&display=swap`)).text()
    document.head.append(Object.assign(document.createElement("style"), { id: "shadcn-devtools-samples", textContent: css.replace(/font-family: '/g, "font-family: 'sdt ") }))
  } catch {
    samples = false
  }
}

/** Reads what can be known of the app's own look, with ours taken off for a moment. */
export function readOwn() {
  const parent = sheet.parentNode
  sheet.remove()
  const seen = new Map<string, ReturnType<typeof read>>()
  const here = (name: string) => (seen.has(name) ? seen.get(name)! : (seen.set(name, read(`var(--${name})`, document.body)), seen.get(name)!))
  /** Whether the app has these colors just as this theme does. */
  const has = (theme: (typeof themes)[number] | undefined, names: string[]) =>
    names.every((name) => {
      const value = theme?.[mode()][name] ?? ""
      return alike(here(name), isMade(value) ? parse(value) : null)
    })
  const GREYS = ["foreground", "muted-foreground"]
  const text = getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "").trim()
  const radius = variable("radius")
  const { app } = state.server
  state.own = {
    style: app.style?.replace(/^(base|radix|aria|ui-sdk)-/, "") ?? null,
    // What components.json says was so when the app was made. Colors changed since are none of create's,
    // and to say they were would leave no way to choose the one named.
    baseColor: !BASE_COLORS.includes(app.baseColor ?? "") || has(themeOf(app.baseColor), GREYS) ? app.baseColor : (BASE_COLORS.find((name) => has(themeOf(name), GREYS)) ?? null),
    theme: themes.find((theme) => has(theme, ["primary"]) && (theme.name === app.baseColor || !BASE_COLORS.includes(theme.name)))?.name ?? null,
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

/**
 * The app's stylesheet may change after the dev server told of it, or by a hand in the editor. It is
 * read again then, but not while ours lies over it: taking that off for a moment would be seen.
 * To take it off for good is a change of the head as well, so nothing is missed.
 */
export function watchOwn(changed: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    timer ??= setTimeout(() => {
      timer = undefined
      if (sheet.isConnected) return
      const before = JSON.stringify(state.own)
      readOwn()
      if (JSON.stringify(state.own) !== before) changed()
    }, 150)
  }
  new MutationObserver(soon).observe(document.head, { childList: true, subtree: true, characterData: true })
  document.head.addEventListener("load", soon, true)
}

function step(from: Look) {
  const { past, future } = state
  past.push(from)
  if (past.length > 100) past.shift()
  future.length = 0
}

export function setLook(look: Look, stepping = true) {
  const { saved } = state
  if (same(look, saved.look)) return
  if (stepping) step(saved.look)
  const before = previewOf(saved.look)
  saveSteps()
  keep({ look, at: Math.max(Date.now(), saved.at + 1) })
  state.plan = null
  state.notice = state.copied = ""
  dress()
  if (!same(before, previewOf(look))) {
    state.waiting = true
    void send()
  } else later ??= setTimeout(send, 200)
}

// --- trying on ---------------------------------------------------------------

const BEFORE = `${KEY}-before`
/** Shows a look without taking it. The one from before is kept, also over a page load. */
export function tryOn(look: Look) {
  state.before ??= state.saved.look
  sessionStorage.setItem(BEFORE, JSON.stringify(state.before))
  setLook(look, false)
}
export function takeOff() {
  const { before } = state
  state.before = null
  sessionStorage.removeItem(BEFORE)
  if (before) setLook(before, false)
}
/** Takes a look, as one step from the one before it was tried on. */
export function wear(look: Look) {
  const from = state.before ?? state.saved.look
  state.before = null
  sessionStorage.removeItem(BEFORE)
  if (!same(look, from)) step(from)
  setLook(look, false)
  saveSteps()
}
/** After a page load in the middle of trying on. */
export function comeBack() {
  const kept = sessionStorage.getItem(BEFORE)
  sessionStorage.removeItem(BEFORE)
  if (kept) keep({ look: whole(JSON.parse(kept)), at: Date.now() })
}

/** A look with another value for one setting; another template as it comes, with the changes made in the last one forgotten. */
export function withChoice(look: Look, key: Choice, value: string | null): Look {
  if (look[key] === value) return look
  return key === "style" ? { ...OWN, style: value } : changed(look, key, value)
}

let later: ReturnType<typeof setTimeout> | undefined
export const onItsWay = () => later !== undefined
/** Has the dev server serve this look, and keep it for other browsers. */
export function send() {
  clearTimeout(later)
  later = undefined
  const { look, at } = state.saved
  return sendPreview({ ...previewOf(look), look, at })
}

export const tune = (part: Partial<Tokens>, step = true) =>
  setLook({ ...state.saved.look, tokens: { ...state.saved.look.tokens, ...part } }, step)

export function go(from: Look[], to: Look[]) {
  const look = from.pop()
  if (!look) return
  to.push(state.saved.look)
  setLook(look, false)
}

export function setMode(next: Mode) {
  root.classList.toggle("dark", next === "dark")
  if (root.classList.contains("light") && next === "dark") root.classList.remove("light")
  if (root.style.colorScheme) root.style.colorScheme = next
  keep({ mode: next })
}

/** Other details, the template staying as it is. */
export function shuffle() {
  const { look, locks } = state.saved
  const random = generateRandomConfig() as unknown as Record<string, string>
  const next: Look = { ...look }
  for (const key of Object.keys(OWN) as Array<keyof Look>) {
    if (key === "style" || key === "tokens" || locks.includes(key)) continue
    next[key] = random[key] ?? null
  }
  // Create, too, keeps to colours and charts that go together.
  if (!locks.includes("baseColor") && !themeOf(next.baseColor)) next.baseColor = "neutral"
  if (!locks.includes("theme")) {
    const fitting = themes.filter((theme) => theme.name === next.baseColor || !BASE_COLORS.includes(theme.name))
    next.theme = fitting[Math.floor(Math.random() * fitting.length)]!.name
  }
  if (!locks.includes("chartColor")) next.chartColor = null
  // What was set by hand in the place of these would hide them.
  const colors = !["baseColor", "theme", "chartColor"].some((key) => locks.includes(key as Choice))
  next.tokens = { ...look.tokens, ...(locks.includes("radius") ? {} : { radius: null }), ...(colors ? { light: {}, dark: {} } : {}) }
  if (!locks.includes("fontHeading") && Math.random() < 0.6) next.fontHeading = "inherit"
  setLook(next)
}
