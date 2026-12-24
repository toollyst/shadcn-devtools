/** The panel: its frame, what a press does, and the line to the dev server. */
import { read, write, type Oklch } from "./color.ts"
import { panelCss } from "./css.ts"
import { choose, dress, go, loadSamples, mode, onItsWay, readOwn, send, setLook, setMode, shuffle, tune } from "./dress.ts"
import { apply, listen, undoApply } from "./link.ts"
import { edits, fromCode, nameOf, NO_TOKENS, OWN, previewOf, show, styleTitle, takeOther, themeVars, themeTitle, toCode, toCss, type Choice, type Look } from "./look.ts"
import { keep, KEY, load, same, saveSteps, state, touched, whole, type Part, type Shelf, type Tab } from "./state.ts"
import { icon, morph, text, tool } from "./ui.ts"
import { colour, community, custom, editing, fly, MOST, official, SHADOW, use } from "./views.ts"

const root = document.documentElement
const host = document.createElement("div")
host.id = "shadcn-devtools"
host.setAttribute("popover", "manual")
const shadow = host.attachShadow({ mode: "open" })
const panelSheet = new CSSStyleSheet()
panelSheet.replaceSync(panelCss)
shadow.adoptedStyleSheets = [panelSheet]

// --- drawing -----------------------------------------------------------------

function status() {
  const { server, waiting } = state
  if (waiting) return "Switching…"
  const known = server.files.filter((file) => file.installed)
  if (!known.length) return "No shadcn/ui component on this page yet"
  const edited = server.preview.style ? known.filter((file) => file.edited).length : 0
  return `${known.length} component${known.length === 1 ? "" : "s"}${edited ? `, ${edited} edited by you` : ""}`
}

const TABS: Array<[Tab, string]> = [["official", "Official"], ["community", "Community"], ["custom", "Customize"]]
const BODY: Record<Tab, () => string> = { official, community, custom }

function panel() {
  const { saved, past, future, using, plan, waiting } = state
  const dark = mode() === "dark"
  const count = edits(saved.look.tokens)
  const name = nameOf(saved.look)
  const edited = state.server.preview.style ? state.server.files.filter((file) => file.installed && file.edited).map((file) => file.name) : []
  const foot = using
    ? plan
      ? `<button class="quiet" data-do="unplan">Cancel</button><button class="main" data-do="apply" ${plan.files.length ? "" : "disabled"}>Write ${plan.files.length} files</button>`
      : `<button class="quiet" data-do="back">Back</button><button class="main" data-do="plan" ${touched() ? "" : "disabled"}>See what would change</button>`
    : `<button class="quiet" data-do="reset" ${touched() ? "" : "disabled"}>Reset</button><button class="main" data-do="use">Use this look</button>`
  return `<section class="panel" role="region" aria-label="shadcn devtools">
    <header>
      <div class="now" title="${text(name)}${edited.length ? `&#10;Your own changes are kept in ${edited.join(", ")}` : ""}"><strong>${text(name)}</strong><span aria-live="polite" ${waiting ? "data-waiting" : ""}>${text(status())}</span></div>
      ${tool("undo", "Undo", { off: !past.length })}${tool("redo", "Redo", { off: !future.length })}${tool("mode", dark ? "Show light" : "Show dark", { name: dark ? "dark" : "light" })}
      <button class="tool" data-fly="menu" aria-expanded="${state.fly === "menu"}" aria-label="More" title="More">${icon("more")}</button>${tool("close", "Close")}
    </header>
    ${
      using
        ? `<nav class="title"><button data-do="back" aria-label="Back">${icon("back")}Use this look</button></nav>`
        : `<nav>${TABS.map(([tab, title]) => `<button data-tab-to="${tab}" aria-pressed="${saved.tab === tab}">${title}${tab === "custom" && count ? `<small>${count}</small>` : ""}</button>`).join("")}</nav>`
    }
    <div class="body" data-key="${using ? "use" : saved.tab}">${using ? use() : BODY[saved.tab]()}</div>
    <footer>${foot}</footer>
  </section>`
}

function draw() {
  const { saved } = state
  host.dataset.side = saved.side
  if (state.hidden) return shadow.replaceChildren()
  let html = `<button class="opener" data-key="opener" data-do="open" aria-label="Open shadcn devtools" title="shadcn devtools" ${touched() ? "data-touched" : ""}>${icon("open")}</button>`
  if (saved.open) {
    const beside = state.fly ? fly(state.fly) : null
    html = panel() + (beside ? `<aside class="fly ${beside.wide}" data-key="${state.fly}">${beside.html}</aside>` : "")
  }
  morph(shadow, html, state.sliding ? shadow.activeElement : null)
  place()
  paint()
}
let asked = 0
const drawSoon = () => (asked ||= requestAnimationFrame(() => ((asked = 0), draw())))

/** Beside the row it belongs to, or over the panel where the window has no room beside it. */
function place() {
  const beside = shadow.querySelector<HTMLElement>(".fly")
  const frame = shadow.querySelector(".panel")
  if (!beside || !frame) return
  const { top, height, width } = frame.getBoundingClientRect()
  beside.toggleAttribute("data-over", innerWidth < width + beside.offsetWidth + 40)
  const row = shadow.querySelector(`.panel [data-fly="${state.fly}"]`)?.getBoundingClientRect()
  const wanted = row ? row.top - top - 6 : 0
  beside.style.top = `${Math.max(0, Math.min(wanted, height - beside.offsetHeight))}px`
}

let painted = -1
/** The field of all lightnesses and strengths of one hue. */
function paint() {
  const canvas = shadow.querySelector("canvas")
  if (!canvas) return void (painted = -1)
  const { h } = colour(editing()!.name)
  if (h === painted && canvas.dataset.done) return
  painted = h
  const pen = canvas.getContext("2d")!
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      pen.fillStyle = `oklch(${1 - y / (canvas.height - 1)} ${(x / (canvas.width - 1)) * MOST} ${h})`
      pen.fillRect(x, y, 1, 1)
    }
  }
  canvas.dataset.done = "1"
}

// --- taking the look along ---------------------------------------------------

async function copy(what: string) {
  const { look } = state.saved
  const code = toCode(look, state.own)
  const value = what === "css" ? toCss(look, state.server.app) : what === "command" ? `npx shadcn@latest apply --preset ${code}` : code
  try {
    await navigator.clipboard.writeText(value)
    state.copied = what
    setTimeout(() => {
      if (state.copied !== what) return
      state.copied = ""
      draw()
    }, 1500)
  } catch {
    state.notice = "The browser did not let the text be copied."
  }
  draw()
}

const title = () => {
  const { look } = state.saved
  const others = (["font", "iconLibrary", "radius", "menuColor", "menuAccent"] as const).map((key) => look[key]).filter((value) => value !== null)
  const count = edits(look.tokens)
  return [look.style && styleTitle(look.style), look.theme && themeTitle(look.theme), ...others, count && `${count} edit${count === 1 ? "" : "s"}`].filter(Boolean).join(", ") || "Your look, changed"
}

async function writeDown(dry: boolean) {
  const { look } = state.saved
  const shown = show(look, state.server.app)
  const answer = await apply({
    title: title(), style: look.style, menuColor: look.menuColor as never, light: shown.light, dark: shown.dark,
    theme: themeVars(look, shown), fonts: shown.load, tracking: shown.tracking,
    config: { ...(look.baseColor ? { baseColor: look.baseColor } : {}), ...(look.menuAccent ? { menuAccent: look.menuAccent } : {}) },
    dry,
  })
  state.notice = answer.error ?? ""
  if (dry || answer.error) state.plan = answer.error ? null : answer
  else {
    // What is in the files now is the app's own look.
    state.past.length = state.future.length = 0
    setLook({ ...OWN, iconLibrary: look.iconLibrary }, false)
    saveSteps()
    state.plan = null
    state.notice = `Written to ${answer.files.length} files.`
  }
  draw()
  shadow.querySelector(".body")?.scrollTo(0, 0)
}

async function takeBack() {
  const { error, files, kept } = await undoApply()
  state.notice = error ?? `Taken back in ${files.length} files. What you edited since is kept.${kept.length ? ` Not taken back: ${kept.join(", ")}.` : ""}`
  draw()
}

// --- what a press does -------------------------------------------------------

const ACTS: Record<string, () => unknown> = {
  open: () => keep({ open: true }),
  close: () => (keep({ open: false }), (state.fly = null)),
  side: () => (keep({ side: state.saved.side === "left" ? "right" : "left" }), (state.fly = null)),
  hide: () => (state.hidden = true),
  undo: () => go(state.past, state.future),
  redo: () => go(state.future, state.past),
  reset: () => setLook(OWN),
  clear: () => tune(NO_TOKENS),
  shuffle,
  mode: () => setMode(mode() === "dark" ? "light" : "dark"),
  use: () => ((state.using = true), (state.fly = null), (state.notice = "")),
  back: () => ((state.using = false), (state.plan = null), (state.notice = "")),
  plan: () => writeDown(true),
  unplan: () => (state.plan = null),
  apply: () => writeDown(false),
  "undo-apply": takeBack,
  pipette: async () => {
    const picker = new (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper()
    const name = editing()?.name
    const picked = await picker.open().catch(() => null)
    const value = picked && read(picked.sRGBHex, document.body)
    if (name && value) setColour(name, value)
    draw()
  },
}

function press(target: HTMLElement) {
  const { set, other, type, value, do: act, lock, tabTo, shelf, part, face, fly: beside, copy: what, back } = target.dataset
  if (what) return void copy(what)
  if (set) choose({ [set]: value || null })
  else if (other) setLook(takeOther(state.saved.look, other as "style" | "theme", value!))
  else if (type) tune({ [type]: value || null })
  else if (lock) {
    const { locks } = state.saved
    const key = lock as Choice
    keep({ locks: locks.includes(key) ? locks.filter((one) => one !== key) : [...locks, key] })
  } else if (tabTo) {
    keep({ tab: tabTo as Tab })
    state.fly = null
    state.notice = ""
  } else if (shelf) keep({ shelf: shelf as Shelf })
  else if (part) {
    keep({ part: part as Part })
    state.fly = null
  } else if (face) state.face = face as "back" | "front"
  else if (beside) {
    state.fly = state.fly === beside ? null : beside
    state.face = "back"
    if (/:font/.test(beside)) void loadSamples()
  } else if (back) {
    const tokens = { ...state.saved.look.tokens, [mode()]: { ...state.saved.look.tokens[mode()] } }
    for (const key of back.split(",")) {
      if (key in NO_TOKENS) Object.assign(tokens, { [key]: null })
      else delete tokens[mode()][key]
    }
    tune(tokens)
  } else if (act) void ACTS[act]?.()
  draw()
}

function setColour(name: string, value: Oklch, step = true) {
  state.color = { name, value }
  tune({ [mode()]: { ...state.saved.look.tokens[mode()], [name]: write(value) } }, step)
}

/** A moving slider: the app follows at once, and the whole way is one step to undo. */
function slide(input: HTMLInputElement) {
  const key = input.dataset.slide!
  const value = Number(input.value)
  const step = !state.sliding
  state.sliding = true
  if (key === "radius" || key === "spacing" || key === "tracking") tune({ [key]: value }, step)
  else if (key === "h" || key === "a") {
    const { name } = editing()!
    setColour(name, { ...colour(name), [key]: key === "a" ? value / 100 : value }, step)
  } else {
    const shade = state.saved.look.tokens.shadow ?? SHADOW
    tune({ shadow: key === "tint" ? { ...shade, color: `oklch(0.35 0.12 ${value})` } : { ...shade, [key]: value } }, step)
  }
  drawSoon()
}

function dragField(field: HTMLElement, event: PointerEvent) {
  const { name } = editing()!
  const box = field.getBoundingClientRect()
  const within = (share: number) => Math.min(1, Math.max(0, share))
  const move = ({ clientX, clientY }: PointerEvent) => {
    const step = !state.sliding
    state.sliding = true
    setColour(name, { ...colour(name), c: within((clientX - box.left) / box.width) * MOST, l: 1 - within((clientY - box.top) / box.height) }, step)
    drawSoon()
  }
  field.setPointerCapture(event.pointerId)
  field.focus({ preventScroll: true })
  move(event)
  field.addEventListener("pointermove", move)
  field.addEventListener("lostpointercapture", () => {
    field.removeEventListener("pointermove", move)
    state.sliding = false
    draw()
  }, { once: true })
}

/** Arrow keys: over a list from one to the next, over the field of colours in small steps. */
function arrows(event: KeyboardEvent, inner: HTMLElement) {
  const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
  if (!way) return
  const [x, y] = way as [number, number]
  if (inner.dataset.field !== undefined) {
    const { name } = editing()!
    const value = colour(name)
    setColour(name, { ...value, c: Math.min(MOST, Math.max(0, value.c + x * 0.008)), l: Math.min(1, Math.max(0, value.l - y * 0.02)) })
    draw()
  } else {
    const all = inner.closest(".list, .cards, .tiles")?.querySelectorAll<HTMLElement>("button:enabled")
    if (!all) return
    const at = [...all].indexOf(inner)
    const across = inner.closest(".list") ? 1 : 2
    all[Math.min(all.length - 1, Math.max(0, at + x + y * across))]?.focus()
  }
  event.preventDefault()
}

/** One step out: what stands beside the panel first, then the panel itself. */
function escape() {
  if (state.fly) state.fly = null
  else if (state.using) ACTS.back!()
  else ACTS.close!()
  draw()
}

// An open menu or dialog of the app closes on a press outside it. A press on the
// panel is ours alone, so that a menu can stay open while its style changes.
const ours = (event: Event) => event.composedPath().includes(host)
const isField = (target: EventTarget | undefined) => target instanceof HTMLInputElement
for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "focusin", "focusout", "keydown", "keyup"]) {
  window.addEventListener(
    type,
    (event) => {
      if (!ours(event)) return
      event.stopImmediatePropagation()
      const inner = event.composedPath()[0]
      if (!(inner instanceof HTMLElement || inner instanceof SVGElement)) return
      const control = inner.closest("button")
      const field = inner.closest<HTMLElement>("[data-field]")
      if (type === "mousedown" && !isField(inner)) event.preventDefault()
      if (type === "pointerdown" && field) dragField(field, event as PointerEvent)
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") escape()
      else if (type === "keydown" && !isField(inner)) arrows(event as KeyboardEvent, inner as HTMLElement)
      if (type === "click" && control && !control.disabled && !control.closest("form")) press(control)
    },
    { capture: true, passive: false }
  )
}

shadow.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.dataset.slide) slide(event.target)
})
shadow.addEventListener("change", (event) => {
  const { target } = event
  if (!(target instanceof HTMLInputElement)) return
  if (target.dataset.slide) state.sliding = false
  else if (target.dataset.textOf) {
    const value = read(target.value, document.body)
    if (value) setColour(target.dataset.textOf, value)
    target.blur()
  } else return
  draw()
})
shadow.addEventListener("submit", (event) => {
  event.preventDefault()
  const form = event.target as HTMLFormElement
  const look = fromCode(new FormData(form).get("code") as string)
  if (look) {
    setLook({ ...look, tokens: state.saved.look.tokens })
    form.reset()
  }
  state.notice = look ? "" : "That is not a code of ui.shadcn.com/create."
  draw()
})
window.addEventListener("resize", () => state.fly && place())
shadow.addEventListener("scroll", () => state.fly && place(), { capture: true, passive: true })

// --- together ----------------------------------------------------------------

let lastPress = -Infinity
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, (event) => event.isTrusted && !ours(event) && (lastPress = performance.now()), { capture: true, passive: true })
}
new MutationObserver(() => {
  const { saved } = state
  if (saved.mode && mode() !== saved.mode) {
    // An app sets its own mode as it starts. After a press in the app it is the person who switched it there.
    if (performance.now() - lastPress > 1000) return setMode(saved.mode)
    keep({ mode: mode() })
  }
  if (saved.open) draw()
}).observe(root, { attributes: true, attributeFilter: ["class"] })

// Tabs of one app show one look, since the dev server has one for all.
window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return
  const { look, at, locks, mode: next } = load()
  state.saved = { ...state.saved, look, at, locks, mode: next }
  dress()
  draw()
})

async function beginAgain() {
  const key = `${KEY}-reloads`
  const lately = (JSON.parse(sessionStorage.getItem(key) ?? "[]") as number[]).filter((at) => Date.now() - at < 10_000)
  await send()
  // Not on and on, should something else keep changing it.
  if (lately.length >= 3) return
  sessionStorage.setItem(key, JSON.stringify([...lately, Date.now()]))
  location.reload()
}

function start() {
  root.append(host)
  host.showPopover?.()
  if (state.saved.mode) setMode(state.saved.mode)
  dress()
  draw()
  let known = ""
  let first = true
  listen((server) => {
    state.server = server
    const { at } = server.chosen
    // The dev server has one look for every browser: the one chosen last.
    if (at > state.saved.at) {
      keep({ look: whole(server.chosen.look as Partial<Look> | null), at })
      state.plan = null
    } else if (at < state.saved.at && !onItsWay()) {
      // Only at the start does it matter what the page's files came as. Nothing is lost by
      // loading the page once more then, as it has only begun.
      void (first && !same(server.preview, previewOf(state.saved.look)) ? beginAgain() : send())
    }
    first = false
    state.waiting = !same(server.preview, previewOf(state.saved.look))
    const app = JSON.stringify(server.app) + server.applied?.at
    if (app !== known) readOwn()
    known = app
    dress()
    draw()
  })
}
if (document.body) start()
else document.addEventListener("DOMContentLoaded", start)
