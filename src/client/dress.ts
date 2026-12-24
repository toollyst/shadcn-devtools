/** Puts the look on the app: variables, fonts and icons here, components through the dev server. */
import { generateRandomConfig } from "../vendor/preset.ts"
import { showIcons } from "./icons.ts"
import { sendPreview } from "./link.ts"
import { BASE_COLORS, edits, fonts, fontUrl, keyOf, OWN, previewOf, RADII, show, template, themeOf, themes, type Choice, type Look, type Tokens } from "./look.ts"
import { keep, same, saveSteps, state, type Mode } from "./state.ts"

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
  const plain = (value: string | undefined) => (value ?? "").replace(/\s+/g, "")
  const primary = plain(variable("primary"))
  const text = getComputedStyle(document.body).fontFamily.split(",")[0]!.replace(/["']| Variable/g, "").trim()
  const radius = variable("radius")
  const { app } = state.server
  state.own = {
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

export function setLook(look: Look, step = true) {
  const { saved, past, future } = state
  if (same(look, saved.look)) return
  if (step) {
    past.push(saved.look)
    if (past.length > 100) past.shift()
    future.length = 0
  }
  const before = previewOf(saved.look)
  saveSteps()
  const drafts = { ...saved.drafts }
  if (edits(look)) drafts[keyOf(look)] = look
  else delete drafts[keyOf(look)]
  keep({ look, drafts, at: Math.max(Date.now(), saved.at + 1) })
  state.plan = null
  state.notice = state.copied = ""
  dress()
  if (!same(before, previewOf(look))) {
    state.waiting = true
    void send()
  } else later ??= setTimeout(send, 200)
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

/** Another template: as it comes, or as it was left when something was changed in it before. */
export function take(next: Look) {
  const { look, drafts } = state.saved
  if (keyOf(next) === keyOf(look)) return
  if (edits(look)) keep({ left: look })
  setLook(drafts[keyOf(next)] ?? template(next))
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
