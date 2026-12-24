/** The panel: its frame, what a press does, and the line to the dev server. */
import { read, write, type Oklch } from "./color.ts"
import { panelCss } from "./css.ts"
import { dress, go, loadSamples, mode, onItsWay, readOwn, send, setLook, setMode, shuffle, take, tune } from "./dress.ts"
import { apply, listen, undoApply } from "./link.ts"
import { beyondOwn, carried, changed, edits, fromCode, nameOf, NO_TOKENS, otherLook, otherTheme, OWN, previewOf, rounded, show, template, themeVars, toCode, toCss, type Choice, type Look } from "./look.ts"
import { keep, KEY, load, same, saveSteps, state, touched, whole, type Shelf } from "./state.ts"
import { icon, morph, text, tool } from "./ui.ts"
import { colour, editing, fly, MOST, settings, SHADOW, templates, use } from "./views.ts"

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
  const { look } = state.saved
  const count = edits(look)
  const by = otherLook(look.style) || otherTheme(look.theme) ? "Community" : look.style ? "Official" : "Your app"
  return count ? `${by}, ${count} change${count === 1 ? "" : "s"}` : touched() ? `${by} template` : "Your app as it is"
}

function panel() {
  const { saved, past, future, using, plan, waiting } = state
  const dark = mode() === "dark"
  const name = nameOf(saved.look, state.own.style)
  const edited = state.server.preview.style ? state.server.files.filter((file) => file.installed && file.edited).map((file) => file.name) : []
  const foot = using
    ? plan
      ? `<button class="quiet" data-do="unplan">Cancel</button><button class="main" data-do="apply" ${plan.files.length ? "" : "disabled"}>Write ${plan.files.length} files</button>`
      : `<button class="quiet" data-do="back">Back</button><button class="main" data-do="plan" ${touched() ? "" : "disabled"}>See what would change</button>`
    : `<button class="quiet" data-do="reset" ${touched() ? "" : "disabled"}>Reset</button><button class="main" data-do="use">Use this look</button>`
  return `<section class="panel" role="region" aria-label="shadcn devtools">
    <header>
      <div class="now" title="${text(name)}&#10;${state.server.files.filter((file) => file.installed).length} components on this page${edited.length ? `&#10;Your own changes are kept in ${edited.join(", ")}` : ""}"><strong>${text(name)}</strong><span aria-live="polite" ${waiting ? "data-waiting" : ""}>${text(status())}</span></div>
      ${tool("undo", "Undo", { off: !past.length })}${tool("redo", "Redo", { off: !future.length })}${tool("mode", dark ? "Show light" : "Show dark", { name: dark ? "dark" : "light" })}
      <button class="tool" data-fly="menu" aria-expanded="${state.fly === "menu"}" aria-label="More" title="More">${icon("more")}</button>${tool("close", "Close")}
    </header>
    ${using ? `<nav class="title"><button data-do="back" aria-label="Back">${icon("back")}Use this look</button></nav>` : templates()}
    <div class="body" data-key="${using ? "use" : "settings"}">${using ? use() : settings()}</div>
    <footer>${foot}</footer>
  </section>`
}

let drawing = false
function draw() {
  // A field that goes while it has the focus tells of its change, right in the middle of this.
  if (drawing) return void drawSoon()
  const { saved } = state
  host.dataset.side = saved.side
  if (state.hidden) return shadow.replaceChildren()
  let html = `<button class="opener" data-key="opener" data-do="open" aria-label="Open shadcn devtools" title="shadcn devtools" ${touched() ? "data-touched" : ""}>${icon("open")}</button>`
  if (saved.open) {
    const beside = state.fly ? fly(state.fly) : null
    html = panel() + (beside ? `<aside class="fly ${beside.kind}" data-key="${state.fly}">${beside.html}</aside>` : "")
  }
  drawing = true
  try {
    morph(shadow, html, state.sliding ? shadow.activeElement : null)
  } finally {
    drawing = false
  }
  place()
  if (state.fly !== shownFly) shadow.querySelector(".fly [aria-pressed=true]")?.scrollIntoView({ block: "center" })
  shownFly = state.fly
  // The one chosen, wherever it stands in the row.
  const shelf = shadow.querySelector(".shelf") ? `${saved.shelf} ${saved.all}` : ""
  if (shelf && shelf !== shownShelf) shadow.querySelector(".shelf [aria-pressed=true]")?.scrollIntoView({ block: "center", inline: "center" })
  shownShelf = shelf
  paint()
}
let shownFly: string | null = null
let shownShelf = ""
let asked = 0
const drawSoon = () => (asked ||= requestAnimationFrame(() => ((asked = 0), draw())))

/** At the row it belongs to: below it, or above it where there is no room. */
function place() {
  const opened = shadow.querySelector<HTMLElement>(".fly")
  const frame = shadow.querySelector(".panel")?.getBoundingClientRect()
  const from = shadow.querySelector(`.panel [data-fly="${state.fly}"]`)?.getBoundingClientRect()
  if (!opened || !frame || !from) return
  const below = from.bottom - frame.top + 2
  const above = from.top - frame.top - opened.offsetHeight - 2
  const lowest = frame.height - opened.offsetHeight - 8
  opened.style.top = `${below <= lowest ? below : above >= 8 ? above : Math.max(8, lowest)}px`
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
  const count = edits(state.saved.look)
  return nameOf(state.saved.look, state.own.style) + (count ? `, ${count} change${count === 1 ? "" : "s"}` : "")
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
    keep({ drafts: {}, left: null })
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
  reset: () => (setLook(OWN), keep({ drafts: {}, left: null })),
  bring: () => setLook(carried(state.saved.left!, state.saved.look)),
  clear: () => setLook(template(state.saved.look)),
  shuffle,
  all: () => keep({ all: !state.saved.all }),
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
  const { style, theme, choice, value, do: act, lock, shelf, unfold, face, fly: opens, copy: what, back } = target.dataset
  const { look } = state.saved
  if (what) return void copy(what)
  // As with any list that drops down, a press elsewhere puts it away.
  if (state.fly && !opens && !target.closest(".fly")) state.fly = null
  if (style) take({ ...OWN, style: style === state.own.style ? null : style })
  else if (theme) take({ ...look, theme: look.theme === theme ? null : theme })
  else if (choice) setLook(changed(look, choice as Choice, value || null))
  else if (lock) {
    const { locks } = state.saved
    const key = lock as Choice
    keep({ locks: locks.includes(key) ? locks.filter((one) => one !== key) : [...locks, key] })
  } else if (shelf) keep({ shelf: shelf as Shelf })
  else if (unfold) {
    const { unfolded } = state.saved
    keep({ unfolded: unfolded.includes(unfold) ? unfolded.filter((one) => one !== unfold) : [...unfolded, unfold] })
  } else if (face) state.face = face as "back" | "front"
  else if (opens) {
    state.fly = state.fly === opens ? null : opens
    state.face = "back"
    if (/:font/.test(opens)) void loadSamples()
  } else if (back) {
    const next: Look = { ...look, tokens: { ...look.tokens, [mode()]: { ...look.tokens[mode()] } } }
    for (const key of back.split(",")) {
      if (key in OWN) Object.assign(next, { [key]: null })
      if (key in NO_TOKENS) Object.assign(next.tokens, { [key]: null })
      else delete next.tokens[mode()][key]
    }
    setLook(next)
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
  if (key === "radius") setLook(rounded(state.saved.look, value), step)
  else if (key === "spacing" || key === "tracking") tune({ [key]: value }, step)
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
    const all = inner.closest(".list, .cards, .tiles, .swatches")?.querySelectorAll<HTMLElement>("button:enabled")
    if (!all) return
    const at = [...all].indexOf(inner)
    const across = inner.closest(".list") ? 1 : inner.closest(".swatches") ? 7 : 2
    // The strip of themes has two rows, filled from top to bottom.
    const step = inner.closest(".tiles.strip") ? x * 2 + y : inner.closest(".strip") ? x + y : x + y * across
    all[Math.min(all.length - 1, Math.max(0, at + step))]?.focus()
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
      if (type !== "click") return
      if (control && !control.disabled && !control.closest("form")) press(control)
      else if (state.fly && !inner.closest(".fly")) {
        state.fly = null
        draw()
      }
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
    setLook(beyondOwn(look, state.own))
    form.reset()
    state.fly = null
    keep({ shelf: "official" })
  }
  state.notice = look ? "" : "That is not a code of ui.shadcn.com/create."
  draw()
})
// The name of a colour stands below the swatches while one points at it.
shadow.addEventListener("pointerover", (event) => {
  const said = shadow.querySelector<HTMLElement>("[data-said]")
  if (said) said.textContent = (event.target as HTMLElement).closest<HTMLElement>("[data-title]")?.dataset.title ?? said.dataset.said!
})
// A wheel that only turns up and down moves the strip of templates too.
shadow.addEventListener("wheel", (event) => {
  const { deltaX, deltaY, target } = event as WheelEvent
  const strip = (target as Element).closest(".strip")
  if (!strip || Math.abs(deltaX) >= Math.abs(deltaY)) return
  strip.scrollLeft += deltaY
  event.preventDefault()
}, { passive: false })
window.addEventListener("resize", () => state.fly && place())
shadow.addEventListener("scroll", (event) => {
  if (!state.fly || !(event.target as Element).matches(".body")) return
  state.fly = null
  drawSoon()
}, { capture: true, passive: true })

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
  // Only now are the app's own styles all there to be read.
  if (document.readyState !== "complete") window.addEventListener("load", () => (readOwn(), draw()), { once: true })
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
